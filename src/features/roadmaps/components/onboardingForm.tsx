"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ChevronLeft, ChevronRight, LoaderCircle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CareerPathOption } from "@/features/roadmaps/roadmapSchema";

export function OnboardingForm({ careerPaths }: { careerPaths: CareerPathOption[] }) {
  const router = useRouter();
  const carouselRef = useRef<HTMLDivElement>(null);
  const [experienceLevel, setExperienceLevel] = useState("Principiante");
  const [experienceSummary, setExperienceSummary] = useState("");
  const [selectedPathId, setSelectedPathId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function choosePath(path: CareerPathOption) {
    setSelectedPathId(path.id);
  }

  async function createRoadmap(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const selectedPath = careerPaths.find((path) => path.id === selectedPathId);
    if (!selectedPath) {
      setError("Elige la ruta profesional que quieres seguir.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/roadmaps", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ experienceLevel, experienceSummary, targetRole: selectedPath.name, focusArea: selectedPath.description }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "No se pudo crear el roadmap.");
      router.refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "No se pudo crear el roadmap.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="onboarding-shell">
      <header className="onboarding-brand"><span className="brand-mark"><Sparkles size={17} /></span><strong>repwise<span className="brand-period">.</span></strong></header>
      <div className="onboarding-card">
        <span className="eyebrow">TU PRÓXIMA ETAPA EMPIEZA AQUÍ</span>
        <h1>¿En qué te quieres convertir?</h1>
        <p className="onboarding-lead">Cuéntanos desde dónde partes. La IA preparará un roadmap práctico que avance contigo.</p>
        <form className="onboarding-form" onSubmit={createRoadmap}>
          <label className="field-label" htmlFor="experienceLevel">¿Cómo describirías tu experiencia programando?</label>
          <select id="experienceLevel" className="form-select" value={experienceLevel} onChange={(event) => setExperienceLevel(event.target.value)}>
            <option>Principiante</option><option>Intermedio</option><option>Avanzado</option>
          </select>

          <fieldset className="career-path-fieldset">
            <legend className="field-label">Elige la ruta profesional que quieres seguir</legend>
            <div className="skills-carousel">
              <button type="button" className="calendar-nav" aria-label="Rutas anteriores" onClick={() => carouselRef.current?.scrollBy({ left: -250, behavior: "smooth" })}><ChevronLeft size={16} /></button>
              <div className="choice-row" ref={carouselRef} role="listbox" aria-label="Rutas profesionales">
                {careerPaths.map((path) => <button key={path.id} type="button" role="option" aria-selected={selectedPathId === path.id} className={`career-path-card ${selectedPathId === path.id ? "career-path-card-selected" : ""}`} onClick={() => choosePath(path)}><strong>{path.name}</strong><span>{path.description}</span></button>)}
              </div>
              <button type="button" className="calendar-nav" aria-label="Rutas siguientes" onClick={() => carouselRef.current?.scrollBy({ left: 250, behavior: "smooth" })}><ChevronRight size={16} /></button>
            </div>
          </fieldset>

          <div>
            <label className="field-label" htmlFor="experienceSummary">¿Qué has programado hasta ahora?</label>
            <textarea id="experienceSummary" className="goal-input" value={experienceSummary} onChange={(event) => setExperienceSummary(event.target.value)} placeholder="Lenguajes, proyectos, conceptos que ya conoces... (opcional)" maxLength={500} />
          </div>

          {error && <div role="alert" className="error-message">{error}</div>}
          <Button type="submit" disabled={loading || !selectedPathId} className="generate-button">{loading ? <><LoaderCircle size={17} className="animate-spin" /> Diseñando tu roadmap</> : <>Crear mi roadmap <ArrowRight size={16} /></>}</Button>
          <p className="privacy-note"><span className="privacy-dot" /> Tu roadmap se guardará en tu espacio personal.</p>
        </form>
      </div>
      <footer className="onboarding-footer">Pequeños pasos. Una meta a la vez.</footer>
    </main>
  );
}
