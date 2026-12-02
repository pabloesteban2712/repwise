import { generateText, Output } from "ai";
import { roadmapDraftSchema, type RoadmapRequest } from "@/features/roadmaps/roadmapSchema";
import { findLearnerProfile, saveRoadmap } from "@/features/roadmaps/services/roadmapRepository";

export class RoadmapServiceError extends Error {
  constructor(message: string, public readonly code: "AI_NOT_CONFIGURED" | "AI_FAILED") {
    super(message);
    this.name = "RoadmapServiceError";
  }
}

export async function createLearningRoadmap(userId: string, input: RoadmapRequest) {
  const apiKey = process.env.AI_GATEWAY_API_KEY;
  if (!apiKey) throw new RoadmapServiceError("Falta AI_GATEWAY_API_KEY para crear tu roadmap.", "AI_NOT_CONFIGURED");
  let draft: ReturnType<typeof roadmapDraftSchema.parse>;
  try {
    const result = await generateText({
      model: process.env.AI_GATEWAY_MODEL || "openai/gpt-4.1-mini",
      output: Output.object({ schema: roadmapDraftSchema }),
      system: "Eres un mentor técnico que diseña roadmaps de aprendizaje prácticos y progresivos. Ajusta cada paso al nivel real y al puesto objetivo. Incluye fundamentos y, cuando corresponda, programación con lenguajes y herramientas relevantes, bases de datos, diseño de software, testing, APIs y arquitectura. No inventes prerrequisitos avanzados para principiantes. Las tareas deben ser concretas, resolubles y no incluir la solución completa.",
      prompt: [
        `Objetivo profesional: ${input.targetRole}`,
        `Nivel actual: ${input.experienceLevel}`,
        `Experiencia y conocimientos declarados: ${input.experienceSummary || "Sin detalles adicionales"}`,
        `Área de interés adicional: ${input.focusArea || "Sin preferencia adicional"}`,
        "Pon un título de máximo 35 caracteres que nombre solo la especialidad profesional del roadmap. Ejemplos: 'Ciberseguridad', 'Desarrollo Backend', 'Desarrollo Frontend', 'Desarrollo móvil'. No empieces con 'Roadmap para' ni incluyas una explicación de tecnologías o enfoques.",
        "Crea un roadmap completo de 6 a 8 etapas progresivas y 3 o 4 tareas prácticas por etapa (entre 18 y 32 tareas). Debe cubrir desde fundamentos hasta un proyecto de portfolio y una evaluación final; no repitas tareas ni saltes prerrequisitos.",
        "La primera tarea debe poder empezarse hoy. Ordena los prerrequisitos antes de los temas avanzados. Cada tarea incluye objetivo, reto práctico, pista, área técnica, dificultad y minutos estimados.",
      ].join("\n"),
    });
    draft = roadmapDraftSchema.parse(result.output);
  } catch (error) {
    if (error instanceof RoadmapServiceError) throw error;
    throw new RoadmapServiceError("No se pudo crear el roadmap. Inténtalo otra vez.", "AI_FAILED");
  }
  await saveRoadmap(userId, input, draft);
  return draft;
}

export async function createLearningRoadmapFromChat(userId: string, targetRole: string, focusArea = "") {
  const profile = await findLearnerProfile(userId);
  if (!profile) throw new RoadmapServiceError("Primero necesitas crear tu perfil de aprendizaje.", "AI_FAILED");
  return createLearningRoadmap(userId, {
    experienceLevel: profile.experienceLevel,
    experienceSummary: profile.experienceSummary,
    targetRole: targetRole.trim(),
    focusArea: focusArea.trim() || profile.focusArea,
  });
}
