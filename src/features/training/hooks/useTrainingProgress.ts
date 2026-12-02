"use client";

import { useMemo, useSyncExternalStore, type SetStateAction } from "react";
import type { Routine, SessionRecord } from "@/features/routines/routineSchema";

export type ActiveSession = {
  routine: Routine;
  currentExerciseIndex: number;
  completedIds: string[];
  answers: Record<string, string>;
  startedAt: string;
};

export type StoredProgress = {
  activeRoutine: Routine | null;
  activeSession: ActiveSession | null;
  completedSessions: SessionRecord[];
};

const STORAGE_KEY = "repwise-progress-v1";
const CHANGE_EVENT = "repwise-progress-change";
const EMPTY: StoredProgress = {
  activeRoutine: null,
  activeSession: null,
  completedSessions: [],
};
const EMPTY_SNAPSHOT = JSON.stringify(EMPTY);

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

function getSnapshot() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? EMPTY_SNAPSHOT;
  } catch {
    return EMPTY_SNAPSHOT;
  }
}

function getServerSnapshot() {
  return null;
}

function readStoredProgress(snapshot: string | null): StoredProgress {
  if (!snapshot) return EMPTY;
  try {
    const parsed = JSON.parse(snapshot) as Partial<StoredProgress>;
    return {
      activeRoutine: parsed.activeRoutine ?? null,
      activeSession: parsed.activeSession ?? null,
      completedSessions: parsed.completedSessions ?? [],
    };
  } catch {
    return EMPTY;
  }
}

export function useTrainingProgress() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const progress = useMemo(() => readStoredProgress(snapshot), [snapshot]);

  function setProgress(action: SetStateAction<StoredProgress>) {
    const current = readStoredProgress(getSnapshot());
    const next = typeof action === "function" ? action(current) : action;

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(CHANGE_EVENT));
    } catch {
      // The active view still works if browser storage is unavailable.
    }
  }

  return { progress, setProgress, ready: snapshot !== null };
}
