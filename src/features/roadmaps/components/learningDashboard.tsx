"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Activity, ArrowRight, Check, Circle, Code2, Dumbbell, ListTodo, LockKeyhole, LogOut, MessageCircle, Sparkles, Target, Terminal, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ActivityCalendar } from "@/features/training/components/activityCalendar";
import { RoadmapMap } from "@/features/roadmaps/components/roadmapMap";
import { CompletionCertificate } from "@/features/roadmaps/components/completionCertificate";
import type { CodewarsProgress } from "@/features/codewars/codewarsSchema";
import type { CodeChallengeLanguage, CodeLabData } from "@/features/codeLab/codeChallengeSchema";
import { getBriefRoadmapTitle, type CoachMessage, type LearnerProfile, type LearningRoadmap, type RoadmapOption } from "@/features/roadmaps/roadmapSchema";
import type { SessionRecord } from "@/features/routines/routineSchema";

type View = "roadmap" | "tasks" | "codewars" | "codeLab";

// Estas secciones no se descargan hasta que la persona las abre.
const CoachChat = dynamic(() => import("@/features/coach/components/coachChat").then((module) => module.CoachChat), { ssr: false });
const CodewarsChallenges = dynamic(() => import("@/features/codewars/components/codewarsChallenges").then((module) => module.CodewarsChallenges), { ssr: false });
const CodeLab = dynamic(() => import("@/features/codeLab/components/codeLab").then((module) => module.CodeLab), { ssr: false });

export function LearningDashboard({ profile, roadmap, roadmaps, sessions, codewarsProgress, codewarsUnavailable, codeLabData, codeLabUnavailable, initialConversationId, initialMessages }: {
  profile: LearnerProfile; roadmap: LearningRoadmap; roadmaps: RoadmapOption[]; sessions: SessionRecord[];
  codewarsProgress: CodewarsProgress; codewarsUnavailable: boolean;
  codeLabData: CodeLabData; codeLabUnavailable: boolean;
  initialConversationId: string | null; initialMessages: CoachMessage[];
}) {
  const router = useRouter();
  const [view, setView] = useState<View>("roadmap");
  const [coachOpen, setCoachOpen] = useState(false);
  const [coachMounted, setCoachMounted] = useState(false);
  const [codewarsVisited, setCodewarsVisited] = useState(false);
  const [codeLabVisited, setCodeLabVisited] = useState(false);
  const [coachSuggestedPrompt, setCoachSuggestedPrompt] = useState("");
  const [coachPromptVersion, setCoachPromptVersion] = useState(0);
  const [completing, setCompleting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [switchingRoadmap, setSwitchingRoadmap] = useState(false);
  const [switchError, setSwitchError] = useState("");
  const [error, setError] = useState("");
  const allTasks = roadmap.stages.flatMap((stage) => stage.tasks);
  const activeTask = allTasks.find((task) => task.status === "available");
  const completedCount = allTasks.filter((task) => task.status === "completed").length;
  const progress = allTasks.length ? Math.round((completedCount / allTasks.length) * 100) : 0;
  const roadmapComplete = allTasks.length > 0 && completedCount === allTasks.length;
  const roadmapTitle = getBriefRoadmapTitle(roadmap.title);
  const certificateDate = allTasks.flatMap((task) => task.completedAt ? [task.completedAt] : []).sort().at(-1) ?? new Date().toISOString();

  function showView(nextView: View) {
    if (nextView === "codewars") setCodewarsVisited(true);
    if (nextView === "codeLab") setCodeLabVisited(true);
    setView(nextView);
  }

  function openCoach() {
    setCoachMounted(true);
    setCoachOpen(true);
  }

  function toggleCoach() {
    if (!coachOpen) setCoachMounted(true);
    setCoachOpen((isOpen) => !isOpen);
  }

  function requestCodeChallenge(language: CodeChallengeLanguage, topic: string) {
    const languageName = language === "python" ? "Python" : "JavaScript";
    const topicRequest = topic ? ` sobre ${topic}` : " sobre un concepto adecuado a mi nivel y roadmap";
    setCoachSuggestedPrompt(`Genera un reto nuevo de Code Lab en ${languageName}${topicRequest}. Incluye pruebas automáticas y guarda el reto.`);
    setCoachPromptVersion((version) => version + 1);
    openCoach();
  }

  async function switchRoadmap(roadmapId: string) {
    if (!roadmapId || roadmapId === roadmap.id || switchingRoadmap) return;
    setSwitchingRoadmap(true);
    setSwitchError("");
    try {
      const response = await fetch("/api/roadmaps", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roadmapId }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "No se pudo cambiar de roadmap.");
      router.refresh();
    } catch (requestError) {
      setSwitchError(requestError instanceof Error ? requestError.message : "No se pudo cambiar de roadmap.");
    } finally {
      setSwitchingRoadmap(false);
    }
  }

  async function completeTask() {
    if (!activeTask) return;
    setCompleting(true);
    setError("");
    try {
      const response = await fetch("/api/tasks/complete", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId: activeTask.id }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "No se pudo guardar el avance.");
      router.refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "No se pudo guardar el avance.");
    } finally {
      setCompleting(false);
    }
  }

  async function signOut() {
    setSigningOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.refresh();
  }

  return (
    <div className="learning-shell">
      <aside className="learning-sidebar">
        <a className="brand" href="#roadmap" onClick={(event) => { event.preventDefault(); showView("roadmap"); }}><span className="brand-mark"><Dumbbell size={17} /></span><span>repwise<span className="brand-period">.</span></span></a>
        <div className="sidebar-section-label">TU ENTRENAMIENTO</div>
        <nav className="main-nav" aria-label="Navegación principal">
          <button type="button" className={`nav-item ${view === "roadmap" ? "nav-item-active" : ""}`} aria-current={view === "roadmap" ? "page" : undefined} onClick={() => showView("roadmap")}><Target size={17} /> Mi roadmap</button>
          <button type="button" className={`nav-item ${view === "tasks" ? "nav-item-active" : ""}`} aria-current={view === "tasks" ? "page" : undefined} onClick={() => showView("tasks")}><ListTodo size={17} /> Mis tareas</button>
          <button type="button" className={`nav-item ${view === "codewars" ? "nav-item-active" : ""}`} aria-current={view === "codewars" ? "page" : undefined} onClick={() => showView("codewars")}><Code2 size={17} /> Retos Codewars{codewarsProgress.totalPoints > 0 && <span className="nav-live-dot" title={`${codewarsProgress.totalPoints} puntos Codewars`} />}</button>
          <button type="button" className={`nav-item ${view === "codeLab" ? "nav-item-active" : ""}`} aria-current={view === "codeLab" ? "page" : undefined} onClick={() => showView("codeLab")}><Terminal size={17} /> Code Lab{codeLabData.totalPoints > 0 && <span className="nav-live-dot" title={`${codeLabData.totalPoints} puntos de código`} />}</button>
        </nav>
        <div className="sidebar-divider" />
        <div className="sidebar-section-label">TU META</div>
        <div className="learning-goal"><span>{profile.experienceLevel}</span><strong>{profile.targetRole}</strong></div>
        <div className="sidebar-progress"><div className="sidebar-progress-icon"><Activity size={15} /></div><div><strong>{completedCount} tareas</strong><span>completadas</span></div></div>
        <div className="sidebar-bottom"><div className="sidebar-note"><span className="note-spark"><Sparkles size={14} /></span><p>Mejor cada día,<br /><strong>una línea a la vez.</strong></p><span className="note-decoration">✳</span></div></div>
      </aside>

      <main className="learning-main">
        <header className="learning-topbar"><div className="breadcrumb"><span>REPWISE</span><span className="breadcrumb-separator">/</span><strong>{view === "roadmap" ? "Mi roadmap" : view === "tasks" ? "Mis tareas" : view === "codewars" ? "Retos Codewars" : "Code Lab"}</strong></div><div className="learning-topbar-actions">{roadmaps.length > 1 && <label className="roadmap-switcher-label"><span className="sr-only">Cambiar roadmap</span><select className="roadmap-switcher" aria-label="Cambiar roadmap" value={roadmap.id} disabled={switchingRoadmap} onChange={(event) => switchRoadmap(event.target.value)}>{roadmaps.map((item) => <option key={item.id} value={item.id}>{item.targetRole || item.title}</option>)}</select></label>}<span className="learning-level">{profile.experienceLevel}</span><button className="learning-signout" type="button" onClick={signOut} disabled={signingOut} aria-label="Cerrar sesión" title="Cerrar sesión"><LogOut size={15} /><span>{signingOut ? "Saliendo" : "Salir"}</span></button></div></header>
        {switchError && <div role="alert" className="error-message roadmap-switch-error">{switchError}</div>}
          <div className="learning-content roadmap-page" hidden={view !== "roadmap"}>
            <section className="roadmap-hero">
              <span className="eyebrow">TU RUTA PROFESIONAL</span>
              <h1>{roadmapTitle}</h1>
              <p>{roadmap.summary}</p>
              <div className="roadmap-progress-copy"><span><strong>{completedCount}</strong> de {allTasks.length} tareas completadas</span><span>{progress}%</span></div>
              <div className="roadmap-progress-track"><span style={{ width: `${progress}%` }} /></div>
            </section>
            <RoadmapMap stages={roadmap.stages} />
            {roadmapComplete && <CompletionCertificate title={roadmapTitle} targetRole={roadmap.targetRole} completedAt={certificateDate} />}
          </div>

          <div className="learning-content tasks-page" hidden={view !== "tasks"}>
            <section className="tasks-page-heading"><div><span className="eyebrow">ENTRENAMIENTO</span><h1>Mis tareas</h1><p>Avanza paso a paso por las tareas de tu roadmap.</p></div><span className="tasks-total-badge"><Check size={14} /> {completedCount} / {allTasks.length} completadas</span></section>
            <section className="tasks-points-card" aria-label="Saldo de puntos"><span><Sparkles size={16} /> PUNTOS DISPONIBLES</span><strong>{codeLabData.totalPoints}</strong><small>Saldo compartido entre tareas, Code Lab y Codewars</small></section>

            {activeTask ? <section className="current-task-card">
              <div className="current-task-heading"><span className="current-task-icon"><Sparkles size={17} /></span><div><span className="eyebrow">SIGUIENTE EN TU RUTA</span><h2>{activeTask.title}</h2></div><span className="meta-pill"><Timer size={14} /> {activeTask.durationMinutes} min</span></div>
              <div className="task-tags"><span>{activeTask.skillArea}</span><span>{activeTask.difficulty}</span></div>
              <p className="task-objective">{activeTask.objective}</p>
              <div className="task-challenge"><span className="challenge-label">TU RETO</span><p>{activeTask.challenge}</p></div>
              <details className="task-hint"><summary>Ver una pista</summary><p>{activeTask.hint}</p></details>
              {error && <div role="alert" className="error-message">{error}</div>}
              <Button className="task-complete-button" onClick={completeTask} disabled={completing}>{completing ? "Guardando avance..." : <>Completar tarea · ganar 25 puntos <ArrowRight size={16} /></>}</Button>
            </section> : <section className="roadmap-complete"><Check size={23} /><div><strong>Has completado este roadmap.</strong><span>Tu constancia te ha llevado hasta aquí.</span></div></section>}

            <section className="task-list-section">
              <div className="section-title-row compact"><div><span className="eyebrow">TODO TU ENTRENAMIENTO</span><h2>Lista de tareas</h2></div><span className="recent-count">{allTasks.length} TAREAS</span></div>
              {roadmap.stages.map((stage, index) => <article className="task-list-stage" key={stage.id}>
                <div className="task-list-stage-heading"><span className="stage-index">ETAPA {String(index + 1).padStart(2, "0")}</span><h3>{stage.title}</h3></div>
                {stage.tasks.map((task) => <div className={`task-list-item task-list-item-${task.status}`} key={task.id}>
                  <span className="task-list-status">{task.status === "completed" ? <Check size={15} /> : task.status === "locked" ? <LockKeyhole size={14} /> : <Circle size={14} />}</span>
                  <span className="task-list-copy"><strong>{task.title}</strong><small>{task.skillArea} · {task.difficulty} · {task.durationMinutes} min</small></span>
                  <span className={`task-list-state-label task-list-state-${task.status}`}>{task.status === "completed" ? "Completada" : task.status === "locked" ? "Bloqueada" : "Disponible"}</span>
                </div>)}
              </article>)}
            </section>

            <ActivityCalendar sessions={sessions} />
          </div>
          {codewarsVisited && <div hidden={view !== "codewars"}><CodewarsChallenges progress={codewarsProgress} unavailable={codewarsUnavailable} /></div>}
          {codeLabVisited && <div hidden={view !== "codeLab"}><CodeLab key={codeLabData.challenges.map((challenge) => challenge.id).join(":")} data={codeLabData} unavailable={codeLabUnavailable} onRequestChallenge={requestCodeChallenge} /></div>}
        <div className="coach-floating-panel" id="coach-floating-panel" hidden={!coachOpen} role="dialog" aria-modal="false" aria-label="Coach IA">
          {coachMounted && <CoachChat initialConversationId={initialConversationId} initialMessages={initialMessages} onClose={() => setCoachOpen(false)} suggestedPrompt={coachSuggestedPrompt} promptVersion={coachPromptVersion} />}
        </div>
        <Button className="coach-floating-button" type="button" aria-label={coachOpen ? "Cerrar Coach IA" : "Abrir Coach IA"} aria-expanded={coachOpen} aria-controls="coach-floating-panel" aria-haspopup="dialog" onClick={toggleCoach}>
          <MessageCircle size={18} /><span>Coach IA</span><i aria-hidden="true" />
        </Button>
        <footer className="app-footer"><span>REPWISE <span className="footer-dot">●</span> BUILT FOR THE LONG GAME</span><span>Pequeños pasos. Una meta a la vez.</span></footer>
      </main>
    </div>
  );
}
