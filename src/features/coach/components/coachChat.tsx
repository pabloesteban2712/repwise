"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, MessageCircle, Send, Sparkles, X } from "lucide-react";
import type { CoachMessage } from "@/features/roadmaps/roadmapSchema";

export function CoachChat({ initialConversationId, initialMessages, onClose, suggestedPrompt, promptVersion }: { initialConversationId: string | null; initialMessages: CoachMessage[]; onClose: () => void; suggestedPrompt: string; promptVersion: number }) {
  const router = useRouter();
  const [conversationId, setConversationId] = useState(initialConversationId);
  const [messages, setMessages] = useState(initialMessages);
  const [draftState, setDraftState] = useState({ version: 0, content: "" });
  const draft = draftState.version === promptVersion ? draftState.content : suggestedPrompt;
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || sending) return;
    const userMessage: CoachMessage = { id: crypto.randomUUID(), role: "user", content, createdAt: new Date().toISOString() };
    const assistantId = crypto.randomUUID();
    setMessages((current) => [...current, userMessage, { id: assistantId, role: "assistant", content: "", createdAt: new Date().toISOString() }]);
    setDraftState({ version: promptVersion, content: "" });
    setError("");
    setSending(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: content, ...(conversationId ? { conversationId } : {}) }),
      });
      if (!response.ok) {
        const data = await response.json() as { error?: string };
        throw new Error(data.error ?? "El coach no pudo responder.");
      }
      const returnedConversationId = response.headers.get("X-Conversation-Id");
      if (returnedConversationId) setConversationId(returnedConversationId);
      if (!response.body) throw new Error("El stream de respuesta no está disponible.");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        setMessages((current) => current.map((item) => item.id === assistantId ? { ...item, content: item.content + chunk } : item));
      }
      const finalChunk = decoder.decode();
      if (finalChunk) setMessages((current) => current.map((item) => item.id === assistantId ? { ...item, content: item.content + finalChunk } : item));
      router.refresh();
    } catch (requestError) {
      setMessages((current) => current.filter((item) => item.id !== assistantId));
      setError(requestError instanceof Error ? requestError.message : "El coach no pudo responder.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="coach-chat-panel" aria-label="Chat con el coach de Repwise">
      <div className="coach-chat-header"><span className="coach-avatar"><Sparkles size={16} /></span><div><strong>Coach Repwise</strong><span>Conoce tu roadmap y tu progreso</span></div><i /><button className="coach-close-button" type="button" onClick={onClose} aria-label="Cerrar chat"><X size={16} /></button></div>
      <div className="coach-messages" aria-live="polite">
        {messages.length === 0 ? <div className="coach-welcome"><span><MessageCircle size={20} /></span><h2>¿En qué te ayudo?</h2><p>Puedo explicarte un concepto, darte una pista o crear un roadmap nuevo según lo que quieras aprender.</p></div> : messages.map((message) => <div key={message.id} className={`coach-message coach-message-${message.role}`}><span className="coach-message-label">{message.role === "user" ? "TÚ" : "COACH"}</span><p>{message.content || (sending && message.role === "assistant" ? "Pensando..." : "")}</p></div>)}
      </div>
      {error && <div role="alert" className="error-message coach-error">{error}</div>}
      <form className="coach-input-form" onSubmit={sendMessage}>
        <textarea value={draft} onChange={(event) => setDraftState({ version: promptVersion, content: event.target.value })} placeholder="Escribe tu pregunta..." aria-label="Mensaje para el coach" maxLength={2000} rows={2} disabled={sending} />
        <button type="submit" aria-label="Enviar mensaje" disabled={sending || !draft.trim()}>{sending ? <LoaderCircle size={17} className="animate-spin" /> : <Send size={17} />}</button>
      </form>
      <p className="coach-footnote">Pídele una ruta nueva y podrás cambiar entre tus roadmaps guardados.</p>
    </section>
  );
}
