import { z } from "zod";

export const routineRequestSchema = z.object({
  skillId: z.string().uuid(),
  level: z.enum(["Principiante", "Intermedio", "Avanzado"]),
  durationMinutes: z.number().int().min(15).max(120),
  goal: z.string().trim().min(4).max(240),
});

export const routineOutputSchema = z.object({
  title: z.string().min(4).max(70),
  summary: z.string().min(10).max(220),
  exercises: z.array(z.object({
    title: z.string().min(4).max(70),
    durationMinutes: z.number().int().min(5).max(60),
    objective: z.string().min(8).max(180),
    challenge: z.string().min(20).max(800),
    hint: z.string().min(8).max(240),
  })).min(2).max(5),
});

export type Skill = { id: string; slug: string; name: string; description: string };
export type RoutineRequest = z.infer<typeof routineRequestSchema>;
export type RoutineDraft = z.infer<typeof routineOutputSchema>;
export type Exercise = RoutineDraft["exercises"][number] & { id: string; skill: string };
export type Routine = Omit<RoutineDraft, "exercises"> & {
  id: string; totalMinutes: number; skillId: string; skill: string;
  level: string; goal: string; exercises: Exercise[];
};
export type SessionRecord = {
  id: string; routineTitle: string; skill: string; completedAt: string;
  durationMinutes: number; completedExercises: number; totalExercises: number;
};
export type TrainingProgress = {
  activeRoutine: Routine | null; completedSessions: SessionRecord[];
};
