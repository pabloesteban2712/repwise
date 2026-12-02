"use client";

import { useState } from "react";
import { Check, LockKeyhole, MapPin, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { RoadmapStage } from "@/features/roadmaps/roadmapSchema";

const ROW_HEIGHT = 148;

function getStageStatus(stage: RoadmapStage) {
  if (stage.tasks.every((task) => task.status === "completed")) return "completed";
  if (stage.tasks.some((task) => task.status !== "locked")) return "active";
  return "locked";
}

export function RoadmapMap({ stages }: { stages: RoadmapStage[] }) {
  const firstActiveStage = stages.find((stage) => getStageStatus(stage) === "active");
  const [selectedStageId, setSelectedStageId] = useState(firstActiveStage?.id ?? stages[0]?.id ?? "");
  const selectedStage = stages.find((stage) => stage.id === selectedStageId) ?? stages[0];
  const mapHeight = stages.length * ROW_HEIGHT;
  const points = stages.map((_, index) => ({
    x: index % 2 === 0 ? 24 : 76,
    y: index * ROW_HEIGHT + 72,
  }));
  const routePath = points.map((point, index) => {
    if (index === 0) return `M ${point.x} ${point.y}`;
    const previous = points[index - 1];
    const middleY = (previous.y + point.y) / 2;
    return `C ${previous.x} ${middleY}, ${point.x} ${middleY}, ${point.x} ${point.y}`;
  }).join(" ");
  const mobileRoutePath = points.map((point, index) => index === 0
    ? `M 7 ${point.y} L 13 ${point.y}`
    : `L 13 ${point.y}`).join(" ");

  return (
    <section className="roadmap-map-section" aria-labelledby="roadmap-map-title">
      <div className="roadmap-map-heading">
        <div><span className="eyebrow">TU PROGRESO, EN EL MAPA</span><h2 id="roadmap-map-title">Tu ruta de aprendizaje</h2></div>
        <span className="roadmap-map-count">{stages.length} etapas</span>
      </div>

      <div className="roadmap-map-canvas" style={{ height: mapHeight }}>
        <div className="roadmap-map-glow" aria-hidden="true" />
        <svg className="roadmap-map-route" viewBox={`0 0 100 ${mapHeight}`} preserveAspectRatio="none" aria-hidden="true">
          <path d={routePath} className="roadmap-map-route-line roadmap-map-route-desktop" />
          <path d={mobileRoutePath} className="roadmap-map-route-line roadmap-map-route-mobile" />
        </svg>
        {stages.map((stage, index) => {
          const status = getStageStatus(stage);
          const completedTasks = stage.tasks.filter((task) => task.status === "completed").length;
          const selected = stage.id === selectedStage?.id;
          return (
            <Button
              key={stage.id}
              type="button"
              variant="outline"
              className={`roadmap-map-stop roadmap-map-stop-${index % 2 === 0 ? "left" : "right"} roadmap-map-stop-${status} ${selected ? "roadmap-map-stop-selected" : ""}`}
              style={{ top: index * ROW_HEIGHT + 18 }}
              aria-pressed={selected}
              onClick={() => setSelectedStageId(stage.id)}
            >
              <span className="roadmap-map-stop-icon">{status === "completed" ? <Check size={17} /> : status === "locked" ? <LockKeyhole size={15} /> : selected ? <Sparkles size={16} /> : <MapPin size={16} />}</span>
              <span className="roadmap-map-stop-copy"><small>ETAPA {String(index + 1).padStart(2, "0")}</small><strong>{stage.title}</strong><span>{completedTasks} de {stage.tasks.length} tareas</span></span>
              <span className="roadmap-map-stop-status">{status === "completed" ? "Completada" : status === "locked" ? "Por desbloquear" : "En curso"}</span>
            </Button>
          );
        })}
      </div>

      {selectedStage && <article className="roadmap-map-detail" aria-live="polite">
        <div className="roadmap-map-detail-icon"><MapPin size={17} /></div>
        <div className="roadmap-map-detail-copy"><span className="eyebrow">ETAPA {String(selectedStage.position).padStart(2, "0")}</span><h3>{selectedStage.title}</h3><p>{selectedStage.summary}</p></div>
        <div className="roadmap-map-detail-tasks">{selectedStage.tasks.map((task) => <span key={task.id} className={`roadmap-map-task-pill roadmap-map-task-${task.status}`}>{task.status === "completed" ? <Check size={12} /> : task.status === "locked" ? <LockKeyhole size={11} /> : <Sparkles size={11} />}{task.title}</span>)}</div>
      </article>}
    </section>
  );
}
