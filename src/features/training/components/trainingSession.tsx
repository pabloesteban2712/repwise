"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock3,
  Code2,
  Lightbulb,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { Exercise, Routine } from "@/features/routines/routineSchema";
import type { ActiveSession } from "@/features/training/hooks/useTrainingProgress";

type Props = {
  routine: Routine;
  session: ActiveSession | null;
  latestCompleted?: { completedExercises: number; totalExercises: number } | null;
  onStart: () => void;
  onAnswer: (exerciseId: string, value: string) => void;
  onCompleteExercise: () => void;
  onSelectExercise: (index: number) => void;
  onFinish: () => void;
  onBack: () => void;
};

function ExerciseRow({
  exercise,
  index,
  selected,
  completed,
  onSelect,
}: {
  exercise: Exercise;
  index: number;
  selected: boolean;
  completed: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={"exercise-row " + (selected ? "exercise-row-active" : "")}
    >
      {completed ? (
        <span className="exercise-status exercise-status-done"><Check size={14} /></span>
      ) : (
        <span className={"exercise-status " + (selected ? "exercise-status-current" : "")}>
          {String(index + 1).padStart(2, "0")}
        </span>
      )}
      <span className="min-w-0 flex-1 text-left">
        <span className="block truncate text-sm font-semibold text-foreground">{exercise.title}</span>
        <span className="mt-1 block text-xs text-muted-foreground">{exercise.durationMinutes} min · {exercise.skill}</span>
      </span>
      {selected && <ChevronRight size={15} className="text-muted-foreground" />}
    </button>
  );
}

export function TrainingSession({
  routine,
  session,
  latestCompleted,
  onStart,
  onAnswer,
  onCompleteExercise,
  onSelectExercise,
  onFinish,
  onBack,
}: Props) {
  const [showHint, setShowHint] = useState(false);

  if (!session) {
    return (
      <div className="mx-auto w-full max-w-5xl">
        <button type="button" className="back-link" onClick={onBack}>
          <ArrowLeft size={16} /> Volver a mi rutina
        </button>
        <div className="training-intro mt-6">
          <div className="training-intro-copy">
            <span className="eyebrow"><Code2 size={14} /> SESIÓN DE ENTRENAMIENTO</span>
            <h2>{latestCompleted ? "Buen trabajo. Una sesión más." : routine.title}</h2>
            <p>{latestCompleted ? "Tu progreso queda guardado en este dispositivo. ¿Listo para otra sesión?" : routine.summary}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <span className="meta-pill"><Clock3 size={14} /> {routine.totalMinutes} min</span>
              <span className="meta-pill"><Code2 size={14} /> {routine.exercises.length} ejercicios</span>
              <span className="meta-pill">{routine.exercises[0]?.skill}</span>
            </div>
            <Button className="mt-8 h-12 rounded-xl bg-lime px-6 text-sm font-bold text-ink hover:bg-lime/90" onClick={onStart}>
              Empezar sesión <ArrowRight size={16} />
            </Button>
          </div>
          <div className="training-preview">
            <div className="preview-topline">
              <span>VISTA DE LA SESIÓN</span>
              <span className="preview-dot" />
            </div>
            <div className="preview-list">
              {routine.exercises.map((exercise, index) => (
                <div className="preview-exercise" key={exercise.id}>
                  <span className="preview-number">{String(index + 1).padStart(2, "0")}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{exercise.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{exercise.durationMinutes} min · {exercise.skill}</p>
                  </div>
                  <Circle size={16} className="text-border" />
                </div>
              ))}
            </div>
            <div className="preview-foot"><Sparkles size={14} /> Preparada para tu objetivo</div>
          </div>
        </div>
      </div>
    );
  }

  const exercise = routine.exercises[session.currentExerciseIndex];
  const percent = Math.round((session.completedIds.length / routine.exercises.length) * 100);
  const isLast = session.currentExerciseIndex >= routine.exercises.length - 1;

  if (session.completedIds.length === routine.exercises.length) {
    return (
      <div className="mx-auto w-full max-w-3xl">
        <div className="completion-card">
          <div className="completion-icon"><CheckCircle2 size={30} /></div>
          <span className="eyebrow">SESIÓN COMPLETADA</span>
          <h2>Buen entrenamiento.</h2>
          <p>Has terminado {session.completedIds.length} ejercicios de {routine.title}. Tu progreso ya está guardado.</p>
          <div className="completion-stats">
            <div><strong>{routine.totalMinutes}</strong><span>minutos</span></div>
            <div><strong>{session.completedIds.length}</strong><span>ejercicios</span></div>
            <div><strong>{routine.exercises[0]?.skill}</strong><span>habilidad</span></div>
          </div>
          <Button className="h-11 rounded-xl bg-lime px-5 font-bold text-ink hover:bg-lime/90" onClick={onFinish}>
            Guardar sesión <Check size={16} />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl">
      <button type="button" className="back-link" onClick={onBack}>
        <ArrowLeft size={16} /> Salir de la sesión
      </button>
      <div className="session-heading mt-6">
        <div>
          <span className="eyebrow"><Code2 size={14} /> ENTRENAMIENTO EN CURSO</span>
          <h2>{routine.title}</h2>
        </div>
        <span className="meta-pill"><Clock3 size={14} /> {routine.totalMinutes} min</span>
      </div>
      <div className="session-progress">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-foreground">Tu progreso</span>
          <span className="text-muted-foreground">{session.completedIds.length} de {routine.exercises.length} ejercicios</span>
        </div>
        <Progress value={percent} className="mt-3 h-2 bg-secondary [&>div]:bg-lime-dark" />
      </div>
      <div className="session-layout">
        <aside className="session-sidebar">
          <p className="sidebar-label">TU RUTINA</p>
          {routine.exercises.map((item, index) => (
            <ExerciseRow
              key={item.id}
              exercise={item}
              index={index}
              selected={index === session.currentExerciseIndex}
              completed={session.completedIds.includes(item.id)}
              onSelect={() => { onSelectExercise(index); setShowHint(false); }}
            />
          ))}
        </aside>
        <section className="exercise-workspace">
          <div className="exercise-topline">
            <span className="exercise-count">EJERCICIO {String(session.currentExerciseIndex + 1).padStart(2, "0")} <span>/ {String(routine.exercises.length).padStart(2, "0")}</span></span>
            <span className="meta-pill"><Clock3 size={13} /> {exercise.durationMinutes} min</span>
          </div>
          <h3>{exercise.title}</h3>
          <p className="exercise-objective">{exercise.objective}</p>
          <div className="challenge-box">
            <div className="challenge-icon"><Code2 size={17} /></div>
            <div>
              <span className="challenge-label">EL RETO</span>
              <p>{exercise.challenge}</p>
            </div>
          </div>
          <label htmlFor="solution" className="editor-label">TU SOLUCIÓN <span>Escribe aquí tu planteamiento</span></label>
          <div className="code-editor">
            <div className="editor-toolbar"><span className="editor-lights"><i /><i /><i /></span><span>{exercise.skill === "SQL" ? "query.sql" : "solution.py"}</span><span className="editor-language">{exercise.skill}</span></div>
            <textarea
              id="solution"
              value={session.answers[exercise.id] || ""}
              onChange={(event) => onAnswer(exercise.id, event.target.value)}
              placeholder={exercise.skill === "SQL" ? "-- Escribe tu consulta aquí..." : "# Escribe tu solución aquí..."}
              spellCheck={false}
            />
          </div>
          {showHint && <div className="hint-box"><Lightbulb size={16} /><p>{exercise.hint}</p></div>}
          <div className="exercise-actions">
            <button type="button" className="hint-button" onClick={() => setShowHint((value) => !value)}>
              <Lightbulb size={15} /> {showHint ? "Ocultar pista" : "Necesito una pista"}
            </button>
            <Button className="h-11 rounded-xl bg-lime px-5 font-bold text-ink hover:bg-lime/90" onClick={onCompleteExercise}>
              {isLast ? "Terminar ejercicio" : "Marcar y continuar"} <ArrowRight size={16} />
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
