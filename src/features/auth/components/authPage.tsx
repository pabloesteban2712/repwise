"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Code2, LoaderCircle, LockKeyhole, Sparkles } from "lucide-react";

type AuthMode = "login" | "register";

export function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("register");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submitCredentials(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, email, password }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "No se pudo completar el acceso.");
      router.refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "No se pudo completar el acceso.");
    } finally {
      setLoading(false);
    }
  }

  async function continueAsGuest() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth/guest", { method: "POST" });
      if (!response.ok) throw new Error("No se pudo iniciar el modo invitado.");
      router.refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "No se pudo iniciar el modo invitado.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-story" aria-label="Sobre Repwise">
        <Link className="auth-brand" href="/" aria-label="Repwise, inicio"><span className="auth-brand-mark"><Code2 size={19} /></span><span>repwise<span>.</span></span></Link>
        <div className="auth-story-content">
          <span className="auth-kicker"><Sparkles size={13} /> TU GIMNASIO PARA PROGRAMAR</span>
          <h1>Entrena hoy.<br /><span>Construye tu siguiente nivel.</span></h1>
          <p>Un plan a tu medida, sesiones cortas y un roadmap que avanza contigo.</p>
          <div className="auth-roadmap-preview" aria-hidden="true">
            <div className="auth-preview-heading"><span>Tu camino, paso a paso</span><span>01 / 06</span></div>
            <div className="auth-preview-track"><span /></div>
            <div className="auth-preview-steps"><span className="auth-step-done">Fundamentos</span><i /><span>Backend</span><i /><span>Arquitectura</span></div>
          </div>
        </div>
        <span className="auth-story-foot">Una hora de práctica cambia más de lo que parece.</span>
      </section>

      <section className="auth-panel">
        <div className="auth-form-wrap">
          <span className="auth-mobile-brand"><span className="auth-brand-mark"><Code2 size={18} /></span>repwise<span>.</span></span>
          <div className="auth-heading">
            <span className="auth-heading-icon"><LockKeyhole size={17} /></span>
            <span className="auth-kicker">TU ESPACIO DE ENTRENAMIENTO</span>
            <h2>{mode === "register" ? "Empieza tu camino" : "Qué bueno verte"}</h2>
            <p>{mode === "register" ? "Crea una cuenta para guardar tu avance." : "Entra y continúa donde lo dejaste."}</p>
          </div>

          <div className="auth-tabs" role="tablist" aria-label="Acceso">
            <button type="button" role="tab" aria-selected={mode === "register"} className={mode === "register" ? "auth-tab auth-tab-active" : "auth-tab"} onClick={() => { setMode("register"); setError(""); }}>Crear cuenta</button>
            <button type="button" role="tab" aria-selected={mode === "login"} className={mode === "login" ? "auth-tab auth-tab-active" : "auth-tab"} onClick={() => { setMode("login"); setError(""); }}>Iniciar sesión</button>
          </div>

          <form className="auth-form" onSubmit={submitCredentials}>
            <label htmlFor="auth-email">Email</label>
            <input id="auth-email" type="email" autoComplete="email" placeholder="tu@email.com" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={254} />
            <div className="auth-password-label"><label htmlFor="auth-password">Contraseña</label>{mode === "register" && <span>10 caracteres mínimo</span>}</div>
            <input id="auth-password" type="password" autoComplete={mode === "register" ? "new-password" : "current-password"} placeholder="••••••••••" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={10} maxLength={128} />
            {error && <p className="auth-error" role="alert">{error}</p>}
            <button className="auth-submit" type="submit" disabled={loading}>{loading ? <><LoaderCircle size={16} className="animate-spin" /> Un momento</> : <>{mode === "register" ? "Crear mi cuenta" : "Iniciar sesión"}<ArrowRight size={16} /></>}</button>
          </form>

          <div className="auth-divider"><span />o<span /></div>
          <button type="button" className="auth-guest" onClick={continueAsGuest} disabled={loading}>Continuar sin usuario <ArrowRight size={15} /></button>
          <p className="auth-footnote">El modo invitado empieza desde cero y guarda el progreso en este navegador.</p>
        </div>
        <span className="auth-copyright">REPWISE <span>·</span> PRÁCTICA CON PROPÓSITO</span>
      </section>
    </main>
  );
}
