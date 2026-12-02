import { generateText, Output } from "ai";
import { routineOutputSchema, type Routine, type RoutineDraft, type RoutineRequest } from "@/features/routines/routineSchema";
import { findSkill, saveRoutine } from "@/features/routines/services/routineRepository";

export class RoutineServiceError extends Error {
  constructor(message: string, public readonly code: "AI_NOT_CONFIGURED" | "AI_FAILED" | "SKILL_NOT_FOUND") {
    super(message);
    this.name = "RoutineServiceError";
  }
}

function fitExercisesToTime(draft: RoutineDraft, availableMinutes: number) {
  const exercises = draft.exercises.map((exercise) => ({ ...exercise }));
  const total = () => exercises.reduce((sum, exercise) => sum + exercise.durationMinutes, 0);
  while (total() > availableMinutes) {
    const longest = exercises.reduce((best, exercise, index) => exercise.durationMinutes > exercises[best].durationMinutes ? index : best, 0);
    if (exercises[longest].durationMinutes <= 5) break;
    exercises[longest].durationMinutes -= 1;
  }
  return exercises;
}

export async function createRoutine(input: RoutineRequest, userId: string): Promise<Routine> {
  const skill = await findSkill(input.skillId);
  if (!skill) throw new RoutineServiceError("La habilidad seleccionada ya no está disponible.", "SKILL_NOT_FOUND");
  if (!process.env.AI_GATEWAY_API_KEY) throw new RoutineServiceError("Añade AI_GATEWAY_API_KEY a .env.local para activar el entrenador de IA.", "AI_NOT_CONFIGURED");
  let draft: RoutineDraft;
  try {
    const result = await generateText({
      model: process.env.AI_GATEWAY_MODEL || "openai/gpt-4.1-mini",
      output: Output.object({ schema: routineOutputSchema }),
      system: "Eres un entrenador de programación práctico. Diseña ejercicios concretos ajustados al nivel, sin soluciones completas. Todas las tareas deben practicar la habilidad indicada y caber en el tiempo disponible.",
      prompt: ["Diseña una sesión de práctica:", `Habilidad: ${skill.name}. ${skill.description}`, `Nivel: ${input.level}`, `Tiempo: ${input.durationMinutes} minutos`, `Objetivo: ${input.goal}`, "Devuelve entre 2 y 5 ejercicios con reto, objetivo y pista breve."].join("\n"),
    });
    if (!result.output) throw new Error("The model returned no routine.");
    draft = routineOutputSchema.parse(result.output);
  } catch (error) {
    if (error instanceof RoutineServiceError) throw error;
    throw new RoutineServiceError("No se pudo generar la rutina. Inténtalo de nuevo en unos segundos.", "AI_FAILED");
  }
  const exercises = fitExercisesToTime(draft, input.durationMinutes);
  const routine: Routine = {
    ...draft, id: crypto.randomUUID(), skillId: skill.id, skill: skill.name,
    level: input.level, goal: input.goal,
    totalMinutes: exercises.reduce((sum, exercise) => sum + exercise.durationMinutes, 0),
    exercises: exercises.map((exercise) => ({ ...exercise, skill: skill.name, id: crypto.randomUUID() })),
  };
  await saveRoutine(userId, routine);
  return routine;
}
