"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Code2, ExternalLink, LoaderCircle, Medal } from "lucide-react";
import type { CodewarsProgress } from "@/features/codewars/codewarsSchema";

export function CodewarsChallenges({ progress, unavailable }: { progress: CodewarsProgress; unavailable: boolean }) {
  const router = useRouter();
  const [username, setUsername] = useState(progress.username ?? "");
  const [challengeUrl, setChallengeUrl] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [verifying, setVerifying] = useState(false);

  async function verifyChallenge(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (verifying) return;
    setVerifying(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/codewars/verify", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, challengeUrl }),
      });
      const data = await response.json() as { error?: string; message?: string };
      if (!response.ok) throw new Error(data.error ?? "No se pudo verificar el reto.");
      setMessage(data.message ?? "Reto verificado.");
      setChallengeUrl("");
      router.refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "No se pudo verificar el reto.");
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div className="learning-content codewars-page">
      <section className="codewars-heading">
        <div><span className="eyebrow">RETOS EXTERNOS</span><h1>Katas de Codewars</h1><p>Resuelve una kata en Codewars y verifica aquí tu progreso.</p></div>
        <div className="codewars-score"><span><Medal size={16} /> PUNTOS</span><strong>{progress.totalPoints}</strong><small>{progress.completedCount} retos verificados</small></div>
      </section>

      <section className="codewars-verify-card">
        {unavailable && <p className="codewars-feedback codewars-feedback-error" role="status">No se pudo cargar Codewars. Comprueba que ejecutaste la migración <code>005_codewars_rewards.sql</code> en Neon.</p>}
        <div className="codewars-card-heading"><span className="codewars-mark"><Code2 size={19} /></span><div><h2>Verifica un reto completado</h2><p>Buscaremos la kata en el historial público de Codewars.</p></div></div>
        <form className="codewars-form" onSubmit={verifyChallenge}>
          <label><span>Usuario de Codewars</span><input value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Tu nombre de usuario" autoComplete="username" maxLength={50} required disabled={unavailable || verifying || Boolean(progress.username)} /></label>
          <label><span>Enlace a la kata</span><input type="url" value={challengeUrl} onChange={(event) => setChallengeUrl(event.target.value)} placeholder="https://www.codewars.com/kata/..." maxLength={500} required disabled={unavailable || verifying} /></label>
          {error && <p className="codewars-feedback codewars-feedback-error" role="alert">{error}</p>}
          {message && <p className="codewars-feedback codewars-feedback-success" role="status"><BadgeCheck size={15} />{message}</p>}
          <button type="submit" className="codewars-submit" disabled={unavailable || verifying || !username.trim() || !challengeUrl.trim()}>{verifying ? <><LoaderCircle size={16} className="animate-spin" /> Verificando...</> : <><BadgeCheck size={16} /> Verificar y ganar puntos</>}</button>
        </form>
        <p className="codewars-disclaimer">Puntuación: de 8 kyu (10 puntos) a 1 kyu (80); los rangos dan (90 en adelante) dan más. Cada kata puntúa una sola vez. La verificación consulta el perfil público que indiques, pero no confirma que seas su propietario.</p>
      </section>

      <section className="codewars-history">
        <div className="section-title-row compact"><div><span className="eyebrow">TU ACTIVIDAD</span><h2>Retos verificados</h2></div><span className="recent-count">{progress.completedCount} RETOS</span></div>
        {progress.completions.length ? <div className="codewars-list">{progress.completions.map((item) => <article className="codewars-item" key={item.id}>
          <span className="codewars-item-icon"><BadgeCheck size={16} /></span><div className="codewars-item-copy"><strong>{item.challengeName}</strong><span>@{progress.username} · {item.rankId < 0 ? `${Math.abs(item.rankId)} kyu` : `${item.rankId} dan`} · {new Intl.DateTimeFormat("es-ES", { dateStyle: "medium" }).format(new Date(item.completedAt))}</span></div><span className="codewars-item-points">+{item.points} pts</span><a href={item.challengeUrl} target="_blank" rel="noreferrer" aria-label={`Abrir ${item.challengeName} en Codewars`}><ExternalLink size={15} /></a>
        </article>)}</div> : <div className="codewars-empty"><Code2 size={21} /><p>Aún no hay katas verificadas. Completa una en Codewars y pega aquí su enlace.</p></div>}
      </section>
    </div>
  );
}
