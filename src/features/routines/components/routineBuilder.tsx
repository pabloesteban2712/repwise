"use client";

import { useRef, useState, type FormEvent } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Clock3, Code2, LoaderCircle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { Routine, Skill } from "@/features/routines/routineSchema";

type Props = {
  routine: Routine | null;
  skills: Skill[];
  onRoutine: (routine: Routine) => void;
  onStart: () => void;
};

const durations = [20, 30, 45, 60];
const suggestions = ["Practicar bucles", "Mejorar consultas", "Pensar en algoritmos"];

export function RoutineBuilder({ routine, skills, onRoutine, onStart }: Props) {
  const skillsCarousel = useRef<HTMLDivElement>(null);
  const [skillId, setSkillId] = useState(skills[0]?.id ?? "");
  const [level, setLevel] = useState("Principiante");
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [goal, setGoal] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function generateRoutine(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/routines", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ skillId, level, durationMinutes, goal }),
      });
      const data = (await response.json()) as Routine | { error?: string };
      if (!response.ok) {
        throw new Error("error" in data && data.error ? data.error : "No se pudo crear la rutina.");
      }
      onRoutine(data as Routine);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Ha ocurrido un error. Inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="builder-grid">
      <Card className="builder-card border-0 shadow-none">
        <div className="card-heading">
          <div className="section-icon"><Sparkles size={18} /></div>
          <div><h3>Diseña tu sesión</h3><p>Tu entrenador la adapta a ti.</p></div>
        </div>
        <form onSubmit={generateRoutine} className="builder-form">
          <fieldset>
            <legend>¿Qué quieres entrenar?</legend>
            <p className="skill-options-note"><Sparkles size={12} /> Opciones propuestas por IA</p>
            <div className="skills-carousel">
              <button type="button" className="calendar-nav" aria-label="Ver opciones anteriores" onClick={() => skillsCarousel.current?.scrollBy({ left: -230, behavior: "smooth" })}><ChevronLeft size={16} /></button>
              <div className="choice-row" ref={skillsCarousel} role="listbox" aria-label="Áreas recomendadas por IA">
              {skills.map((item) => (
                <button key={item.id} type="button" role="option" aria-selected={skillId === item.id} className={"choice-card " + (skillId === item.id ? "choice-card-active" : "")} onClick={() => setSkillId(item.id)}>
                  <span className="skill-mark">{item.name.slice(0, 2)}</span>
                  <strong>{item.name}</strong>
                  <span className="skill-description">{item.description}</span>
                  {skillId === item.id && <span className="choice-selected" aria-hidden="true" />}
                </button>
              ))}
              </div>
              <button type="button" className="calendar-nav" aria-label="Ver siguientes opciones" onClick={() => skillsCarousel.current?.scrollBy({ left: 230, behavior: "smooth" })}><ChevronRight size={16} /></button>
            </div>
          </fieldset>

          <div className="field-row">
            <label className="field-label" htmlFor="level">Tu nivel</label>
            <select id="level" className="form-select" value={level} onChange={(event) => setLevel(event.target.value)}>
              <option>Principiante</option><option>Intermedio</option><option>Avanzado</option>
            </select>
          </div>

          <fieldset>
            <legend>Tiempo disponible</legend>
            <div className="duration-row">
              {durations.map((minutes) => (
                <button key={minutes} type="button" onClick={() => setDurationMinutes(minutes)} className={"duration-choice " + (durationMinutes === minutes ? "duration-choice-active" : "")}>
                  {minutes}<span>min</span>
                </button>
              ))}
            </div>
          </fieldset>

          <div>
            <label className="field-label" htmlFor="goal">¿Qué te gustaría mejorar?</label>
            <textarea id="goal" className="goal-input" value={goal} onChange={(event) => setGoal(event.target.value)} placeholder="Ej. Quiero entender mejor los bucles y cómo recorrer listas..." required minLength={4} maxLength={240} />
            <div className="suggestion-row">
              {suggestions.map((item) => <button key={item} type="button" onClick={() => setGoal(item)}>{item}</button>)}
            </div>
          </div>

          {error && <div role="alert" className="error-message">{error}</div>}
          <Button type="submit" disabled={loading || !skillId || skills.length === 0} className="generate-button">
            {loading ? <><LoaderCircle size={17} className="animate-spin" /> Preparando tu rutina</> : <><Sparkles size={16} /> Crear mi rutina <ArrowRight size={16} /></>}
          </Button>
          <p className="privacy-note"><span className="privacy-dot" /> Tu rutina queda guardada en tu espacio.</p>
        </form>
      </Card>

      <div className="routine-result-column">
        {routine ? (
          <Card className="routine-result-card border-0 shadow-none">
            <div className="result-topline"><Badge className="result-badge"><Sparkles size={12} /> PLAN PERSONALIZADO</Badge><span className="meta-pill"><Clock3 size={14} /> {routine.totalMinutes} min</span></div>
            <h3>{routine.title}</h3>
            <p className="result-summary">{routine.summary}</p>
            <div className="result-exercises">
              {routine.exercises.map((exercise, index) => (
                <div className="result-exercise" key={exercise.id}>
                  <span className="result-index">{String(index + 1).padStart(2, "0")}</span>
                  <div className="min-w-0 flex-1"><div className="flex items-center gap-2"><strong>{exercise.title}</strong><Badge variant="outline" className="skill-badge">{exercise.skill}</Badge></div><p>{exercise.objective}</p></div>
                  <span className="result-duration">{exercise.durationMinutes}m</span>
                </div>
              ))}
            </div>
            <Button className="start-button" onClick={onStart}>Empezar entrenamiento <ArrowRight size={16} /></Button>
            <p className="ai-note"><Sparkles size={13} /> Generada por tu entrenador de IA</p>
          </Card>
        ) : (
          <div className="empty-routine-card">
            <div className="empty-graphic">
              <div className="empty-orbit empty-orbit-one" /><div className="empty-orbit empty-orbit-two" />
              <div className="empty-code"><Code2 size={26} /></div><span className="empty-spark"><Sparkles size={14} /></span>
            </div>
            <span className="eyebrow">TU PRÓXIMA SESIÓN</span>
            <h3>Entrena con intención.</h3>
            <p>Cuéntale a tu entrenador qué quieres mejorar. Preparará ejercicios a tu medida.</p>
            <div className="empty-mini-row"><span><Clock3 size={14} /> A tu ritmo</span><span><Sparkles size={14} /> Hecho para ti</span></div>
          </div>
        )}
        <div className="coach-tip"><span className="tip-mark">i</span><p><strong>Un buen entrenamiento, poco a poco.</strong><br />Las sesiones cortas y constantes ayudan a mantener el hábito.</p></div>
      </div>
    </div>
  );
}
