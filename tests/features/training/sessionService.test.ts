import { describe, expect, it } from "vitest";
import type { Routine } from "@/features/routines/routineSchema";
import {
  completeCurrentExercise,
  createActiveSession,
  createSessionRecord,
  saveExerciseAnswer,
} from "@/features/training/services/sessionService";

const routine: Routine = {
  id: "routine-1",
  title: "Python con listas",
  summary: "Practica recorridos y filtros.",
  totalMinutes: 25,
  skillId: "11111111-1111-4111-8111-111111111111",
  skill: "Python",
  level: "Principiante",
  goal: "Practicar listas",
  exercises: [
    {
      id: "exercise-1",
      title: "Filtra valores",
      skill: "Python",
      durationMinutes: 15,
      objective: "Quédate con los pares.",
      challenge: "Devuelve una lista con solo los números pares.",
      hint: "Usa el operador módulo.",
    },
    {
      id: "exercise-2",
      title: "Cuenta elementos",
      skill: "Python",
      durationMinutes: 10,
      objective: "Cuenta las apariciones.",
      challenge: "Cuenta cuántas veces aparece un nombre en la lista.",
      hint: "Empieza con un contador en cero.",
    },
  ],
};

describe("session workflow", () => {
  it("saves answers, completes exercises, and records the session", () => {
    const started = createActiveSession(routine, new Date("2026-12-01T10:00:00Z"));
    const answered = saveExerciseAnswer(started, "exercise-1", "def pares(items): ...");
    const firstDone = completeCurrentExercise(answered);
    const allDone = completeCurrentExercise(firstDone);
    const record = createSessionRecord(allDone, new Date("2026-12-01T10:30:00Z"));

    expect(firstDone.currentExerciseIndex).toBe(1);
    expect(firstDone.answers["exercise-1"]).toContain("def pares");
    expect(allDone.completedIds).toEqual(["exercise-1", "exercise-2"]);
    expect(record.completedExercises).toBe(2);
    expect(record.durationMinutes).toBe(25);
    expect(record.skill).toBe("Python");
  });
});
