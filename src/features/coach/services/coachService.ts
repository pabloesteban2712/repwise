import { isStepCount, streamText, tool } from "ai";
import { z } from "zod";
import { getCoachContext, getOrCreateConversation, listRecentCoachMessages, saveCoachMessage } from "@/features/coach/services/coachRepository";
import { createLearningRoadmapFromChat } from "@/features/roadmaps/services/roadmapService";
import { createCodeChallenge } from "@/features/codeLab/services/codeChallengeService";

export class CoachServiceError extends Error {
  constructor(message: string, public readonly code: "AI_NOT_CONFIGURED" | "COACH_FAILED") {
    super(message);
    this.name = "CoachServiceError";
  }
}

export async function startCoachReply(userId: string, message: string, requestedConversationId?: string) {
  if (!process.env.AI_GATEWAY_API_KEY) throw new CoachServiceError("Falta AI_GATEWAY_API_KEY para activar el coach.", "AI_NOT_CONFIGURED");
  try {
    const context = await getCoachContext(userId);
    const conversationId = await getOrCreateConversation(userId, requestedConversationId);
    await saveCoachMessage(userId, conversationId, "user", message);
    const history = await listRecentCoachMessages(userId, conversationId);
    const currentTask = context.tasks.find((task) => task.status === "available")?.title ?? "No hay ninguna tarea desbloqueada";
    const completed = context.tasks.filter((task) => task.status === "completed").map((task) => task.title);
    let roadmapCreated = false;
    let codeChallengeCreated = false;
    const result = streamText({
      model: process.env.AI_GATEWAY_MODEL || "openai/gpt-4.1-mini",
      system: [
        "Eres el coach técnico de Repwise. Respondes en español, con claridad y ánimo, sin resolver automáticamente los retos completos.",
        `Objetivo profesional: ${context.profile.targetRole}. Nivel: ${context.profile.experienceLevel}. Experiencia: ${context.profile.experienceSummary || "sin detalles"}. Área de interés: ${context.profile.focusArea || "sin preferencia"}.`,
        `Roadmap: ${completed.length} tareas completadas en el contexto consultado. Tarea actual: ${currentTask}. Tareas completadas recientes: ${completed.join("; ") || "ninguna"}.`,
        "Si pregunta qué practicar, oriéntale hacia la tarea actual del roadmap. Si está bloqueado, da una pista gradual y pregunta qué intentó.",
        "Si pide explícitamente crear o añadir un roadmap nuevo, usa la herramienta createRoadmap con el objetivo que describa. No la uses para preguntas hipotéticas ni para explicar qué es un roadmap. Tras crearla, confirma que ya está activa y que el roadmap anterior sigue guardado.",
        "Si pide un reto de programación para resolver en el Code Lab, usa createCodeChallenge. Elige Python o JavaScript según la preferencia que indique y el roadmap activo; tras generarlo y guardarlo, dile que encontrará el reto en Code Lab. No muestres ni adelantes su solución: solo se desbloquea con el botón de Code Lab por 25 puntos.",
      ].join("\n"),
      messages: history.map(({ role, content }) => ({ role, content })),
      tools: {
        createRoadmap: tool({
          description: "Crea y activa un roadmap de aprendizaje nuevo. Úsala solo cuando la persona pida explícitamente crear o añadir una ruta; el objetivo debe ser concreto.",
          inputSchema: z.object({
            targetRole: z.string().trim().min(4).max(100).describe("El rol o área técnica que la persona quiere aprender"),
            focusArea: z.string().trim().max(100).optional().describe("Tecnologías o temas concretos que quiere incluir"),
          }),
          execute: async ({ targetRole, focusArea }) => {
            if (roadmapCreated) return { success: false, message: "Ya se ha generado una ruta en esta petición." };
            roadmapCreated = true;
            try {
              const roadmap = await createLearningRoadmapFromChat(userId, targetRole, focusArea);
              return { success: true, title: roadmap.title, targetRole };
            } catch (error) {
              return { success: false, message: error instanceof Error ? error.message : "No se pudo crear el roadmap." };
            }
          },
        }),
        createCodeChallenge: tool({
          description: "Genera y guarda un reto de código con pruebas automáticas para Code Lab. Úsala cuando la persona quiera un ejercicio concreto para programar y ejecutar.",
          inputSchema: z.object({
            topic: z.string().trim().min(3).max(120).describe("Tema o habilidad que quiere practicar"),
            language: z.enum(["python", "javascript"]).describe("Lenguaje adecuado al reto o el que ha pedido el usuario"),
          }),
          execute: async ({ topic, language }) => {
            if (codeChallengeCreated) return { success: false, message: "Ya se ha generado un reto en esta petición." };
            codeChallengeCreated = true;
            try {
              return { success: true, ...(await createCodeChallenge(userId, { topic, language })) };
            } catch (error) {
              return { success: false, message: error instanceof Error ? error.message : "No se pudo crear el reto." };
            }
          },
        }),
      },
      stopWhen: isStepCount(2),
      onFinish: async ({ text }) => {
        if (text.trim()) await saveCoachMessage(userId, conversationId, "assistant", text);
      },
    });
    return { result, conversationId };
  } catch (error) {
    if (error instanceof CoachServiceError) throw error;
    throw new CoachServiceError("El coach no pudo responder. Inténtalo otra vez.", "COACH_FAILED");
  }
}
