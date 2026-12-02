import type { Routine, SessionRecord } from "@/features/routines/routineSchema";
import type { ActiveSession } from "@/features/training/hooks/useTrainingProgress";

export function createActiveSession(
  routine: Routine,
  startedAt = new Date(),
): ActiveSession {
  return {
    routine,
    currentExerciseIndex: 0,
    completedIds: [],
    answers: {},
    startedAt: startedAt.toISOString(),
  };
}

export function saveExerciseAnswer(
  session: ActiveSession,
  exerciseId: string,
  answer: string,
): ActiveSession {
  return {
    ...session,
    answers: { ...session.answers, [exerciseId]: answer },
  };
}

export function completeCurrentExercise(session: ActiveSession): ActiveSession {
  const exercise = session.routine.exercises[session.currentExerciseIndex];
  if (!exercise) return session;

  const completedIds = session.completedIds.includes(exercise.id)
    ? session.completedIds
    : [...session.completedIds, exercise.id];

  return {
    ...session,
    completedIds,
    currentExerciseIndex: Math.min(
      session.currentExerciseIndex + 1,
      session.routine.exercises.length - 1,
    ),
  };
}

export function createSessionRecord(
  session: ActiveSession,
  completedAt = new Date(),
): SessionRecord {
  return {
    id: crypto.randomUUID(),
    routineTitle: session.routine.title,
    skill: session.routine.skill,
    completedAt: completedAt.toISOString(),
    durationMinutes: session.routine.totalMinutes,
    completedExercises: session.completedIds.length,
    totalExercises: session.routine.exercises.length,
  };
}
