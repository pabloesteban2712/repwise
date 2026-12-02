"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bot, Check, Code2, Play, Sparkles } from "lucide-react";
import type { CodeChallengeLanguage, CodeLabData } from "@/features/codeLab/codeChallengeSchema";

export function CodeLab({ data, unavailable, onRequestChallenge }: { data: CodeLabData; unavailable: boolean; onRequestChallenge: (language: CodeChallengeLanguage, topic: string) => void }) {
  const router = useRouter();
  const challenges = data.challenges;
  const [selectedId, setSelectedId] = useState(data.challenges[0]?.id ?? "");
  const [language, setLanguage] = useState<CodeChallengeLanguage>("javascript");
  const [topic, setTopic] = useState("");

  function requestChallenge() {
    onRequestChallenge(language, topic.trim());
  }
  const selected = challenges.find((challenge) => challenge.id === selectedId) ?? challenges[0];
  const [solutionCompleted, setSolutionCompleted] = useState(false);
  const selectedCompleted = Boolean(selected?.completedAt) || solutionCompleted;
  const [codeByChallenge, setCodeByChallenge] = useState<Record<string, string>>({});
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState("");
  const [solution, setSolution] = useState("");
  const [solutionError, setSolutionError] = useState("");
  const [loadingSolution, setLoadingSolution] = useState(false);
  const [runResult, setRunResult] = useState<{ message: string; output: string; passed: boolean } | null>(null);
  const sourceCode = selected ? codeByChallenge[selected.id] ?? selected.starterCode : "";

  async function viewSolution() {
    if (!selected || loadingSolution || !selected.solutionAvailable) return;
    setLoadingSolution(true);
    setSolutionError("");
    try {
      const response = await fetch("/api/code-challenges/solution", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeId: selected.id }),
      });
      const data = await response.json() as { error?: string; solution?: string; pointsBalance?: number; pointsSpent?: number; completed?: boolean };
      if (!response.ok) throw new Error(data.error ?? "No se pudo desbloquear la solución.");
      setSolution(data.solution ?? "");
      setSolutionCompleted(true);
      setRunResult({ message: `Ejercicio completado. Saldo actual: ${data.pointsBalance ?? "actualizando"} puntos.`, output: "", passed: true });
      router.refresh();
    } catch (error) {
      setSolutionError(error instanceof Error ? error.message : "No se pudo desbloquear la solución.");
    } finally {
      setLoadingSolution(false);
    }
  }

  async function runChallenge() {
    if (!selected || running) return;
    setRunning(true);
    setRunError("");
    setRunResult(null);
    try {
      const response = await fetch("/api/code-challenges/run", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeId: selected.id, sourceCode }),
      });
      const data = await response.json() as { error?: string; passed?: boolean; passedCount?: number; totalTests?: number; awardedPoints?: number; pointsBalance?: number; alreadyCompleted?: boolean; output?: string };
      if (!response.ok) throw new Error(data.error ?? "No se pudo ejecutar el reto.");
      const passed = Boolean(data.passed);
      const message = passed
        ? data.awardedPoints ? `Todas las pruebas pasaron. +${data.awardedPoints} puntos; saldo actual: ${data.pointsBalance ?? "actualizando"}.` : "El reto ya estaba completado; no se han sumado puntos otra vez."
        : `Han pasado ${data.passedCount ?? 0} de ${data.totalTests ?? 0} pruebas.`;
      setRunResult({ message, output: data.output ?? "", passed });
      if (passed) router.refresh();
    } catch (error) {
      setRunError(error instanceof Error ? error.message : "No se pudo ejecutar el reto.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="learning-content code-lab-page">
      <section className="code-lab-heading"><div><span className="eyebrow">PRÁCTICA CON IA</span><h1>Code Lab</h1><p>El coach crea retos con pruebas automáticas a partir de lo que quieres practicar.</p></div><div className="code-lab-score"><span>PUNTOS</span><strong>{data.totalPoints}</strong></div></section>
      <section className="code-lab-generate-bar" aria-label="Configurar un reto nuevo"><label htmlFor="code-lab-language">Lenguaje del reto<select id="code-lab-language" value={language} onChange={(event) => setLanguage(event.target.value as CodeChallengeLanguage)}><option value="javascript">JavaScript</option><option value="python">Python</option></select></label><label className="code-lab-topic-label" htmlFor="code-lab-topic">Tema (opcional)<input id="code-lab-topic" value={topic} onChange={(event) => setTopic(event.target.value)} maxLength={100} placeholder="Ej. arrays, SQL, APIs" /></label><button type="button" className="code-lab-request-button" onClick={requestChallenge}><Bot size={16} /> Pedir reto al Coach IA</button></section>
      {unavailable && <p className="code-lab-warning" role="status">Ejecuta las migraciones <code>006_code_lab.sql</code> y <code>007_code_lab_solutions.sql</code> y <code>008_shared_points.sql</code> y <code>009_roadmap_task_points.sql</code> en Neon para guardar retos, soluciones y puntos.</p>}
      {challenges.length === 0 ? <section className="code-lab-empty"><span><Sparkles size={20} /></span><h2>¿Qué quieres entrenar hoy?</h2><p>Elige arriba el lenguaje y, si quieres, el tema. El Coach IA preparará un reto con pruebas automáticas.</p></section> : <section className="code-lab-workspace">
        <aside className="code-lab-challenge-list"><div className="code-lab-list-heading"><strong>TUS RETOS</strong><span>{challenges.length}</span></div>{challenges.map((challenge) => <button type="button" key={challenge.id} className={`code-lab-challenge-option ${challenge.id === selected?.id ? "code-lab-challenge-option-active" : ""}`} onClick={() => { setSelectedId(challenge.id); setRunError(""); setRunResult(null); setSolution(""); setSolutionCompleted(false); setSolutionError(""); }}><span>{challenge.completedAt || (challenge.id === selected?.id && solutionCompleted) ? <Check size={15} /> : <Code2 size={15} />}</span><strong>{challenge.title}</strong><small>{challenge.language === "python" ? "PYTHON" : "JAVASCRIPT"} · {challenge.points} PTS</small></button>)}<button type="button" className="code-lab-add-challenge" onClick={requestChallenge}><Sparkles size={14} /> Generar otro con IA</button></aside>
        {selected && <div className="code-lab-editor-panel">
          <div className="code-lab-editor-heading"><div><span className="eyebrow">{selected.language === "python" ? "PYTHON" : "JAVASCRIPT"}</span><h2>{selected.title}</h2></div><span className={`code-lab-status ${selectedCompleted ? "code-lab-status-completed" : ""}`}>{selectedCompleted ? <><Check size={13} /> Completado</> : `${selected.points} puntos`}</span></div>
          <p className="code-lab-objective">{selected.objective}</p>
          <label className="code-lab-editor-label" htmlFor="code-lab-editor">TU CÓDIGO</label>
          <textarea id="code-lab-editor" className="code-lab-editor" value={sourceCode} onChange={(event) => setCodeByChallenge((current) => ({ ...current, [selected.id]: event.target.value }))} spellCheck={false} aria-label="Editor de código" disabled={unavailable || running || selectedCompleted} />
          <div className="code-lab-run-row"><button type="button" className="code-lab-run-button" onClick={runChallenge} disabled={unavailable || running || selectedCompleted || !sourceCode.trim()}>{running ? <><Play size={15} className="animate-pulse" /> Compilando y comprobando...</> : <><Play size={15} /> Ejecutar pruebas y sumar puntos</>}</button><span>Las pruebas dan +{selected.points} puntos al pasar todas.</span></div>
          <div className="code-lab-solution-actions"><button type="button" className="code-lab-solution-button" onClick={viewSolution} disabled={!selected.solutionAvailable || loadingSolution}>{loadingSolution ? "Desbloqueando…" : !selected.solutionAvailable ? "Solución no disponible" : selected.solutionUnlocked ? "Ver solución" : "Ver solución · 25 puntos"}</button><span>{!selected.solutionAvailable ? "Este reto es anterior al guardado de soluciones; genera uno nuevo." : selected.solutionUnlocked ? "Ya has desbloqueado esta solución." : "Desbloquearla descuenta 25 puntos de tu saldo."}</span></div>
          {solutionError && <p className="code-lab-result code-lab-result-error" role="alert">{solutionError}</p>}
          {solution && <section className="code-lab-solution" aria-label="Solución de referencia"><h3>Solución de referencia</h3><pre><code>{solution}</code></pre></section>}
          {runError && <p className="code-lab-result code-lab-result-error" role="alert">{runError}</p>}
          {runResult && <div className={`code-lab-result ${runResult.passed ? "code-lab-result-success" : "code-lab-result-error"}`} role="status"><strong>{runResult.message}</strong>{runResult.output && <pre>{runResult.output}</pre>}</div>}
          <p className="code-lab-runtime-note"><Play size={13} /> El código y las entradas de prueba se envían a Judge0 CE para ejecutarse en un entorno aislado. No incluyas secretos.</p>
        </div>}
      </section>}
    </div>
  );
}
