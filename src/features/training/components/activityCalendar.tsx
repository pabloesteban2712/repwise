"use client";

import { useMemo, useState } from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import type { SessionRecord } from "@/features/routines/routineSchema";

type Props = { sessions: SessionRecord[] };

export function ActivityCalendar({ sessions }: Props) {
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const activeDays = useMemo(() => {
    const days = new Map<string, SessionRecord[]>();
    sessions.forEach((session) => {
    const date = new Date(session.completedAt);
    const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
      days.set(key, [...(days.get(key) ?? []), session]);
    });
    return days;
  }, [sessions]);
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
  const offset = (firstDay.getDay() + 6) % 7;
  const dayCount = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const weekCount = Math.ceil((offset + dayCount) / 7);
  const keys = Array.from({ length: weekCount * 7 }, (_, index) => {
    const day = index - offset + 1;
    return day > 0 && day <= dayCount ? day : null;
  });
  const monthSessions = sessions.filter((session) => {
    const date = new Date(session.completedAt);
    return date.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth();
  });
  const selectedSessions = selectedDay ? (activeDays.get(selectedDay) ?? []) : [];

  return (
    <section className="recent-section" aria-label="Calendario de actividad">
      <div className="section-title-row compact">
        <div><span className="eyebrow">TU CONSTANCIA</span><h2>Actividad</h2></div>
        <div className="flex items-center gap-2">
          <button type="button" className="calendar-nav" aria-label="Mes anterior" onClick={() => { setSelectedDay(null); setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1)); }}><ChevronLeft size={16} /></button>
          <span className="min-w-28 text-center text-sm font-medium capitalize">{new Intl.DateTimeFormat("es-ES", { month: "long", year: "numeric" }).format(month)}</span>
          <button type="button" className="calendar-nav" aria-label="Mes siguiente" onClick={() => { setSelectedDay(null); setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1)); }}><ChevronRight size={16} /></button>
        </div>
      </div>
      <div className="activity-calendar">
        {["L", "M", "X", "J", "V", "S", "D"].map((day, index) => <span className="calendar-weekday" key={`${day}-${index}`}>{day}</span>)}
        {keys.map((day, index) => {
          if (!day) return <span className="calendar-day calendar-day-empty" key={index} />;
          const date = new Date(month.getFullYear(), month.getMonth(), day);
          const daySessions = activeDays.get(`${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`) ?? [];
          const dateKey = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
          return <button type="button" key={dateKey} className={`calendar-day ${daySessions.length ? "calendar-day-active" : ""} ${selectedDay === dateKey ? "calendar-day-selected" : ""}`} aria-label={`${day} ${new Intl.DateTimeFormat("es-ES", { month: "long" }).format(date)}${daySessions.length ? `, ${daySessions.length} sesiones` : ""}`} aria-pressed={selectedDay === dateKey} onClick={() => setSelectedDay(selectedDay === dateKey ? null : dateKey)} title={daySessions.map((item) => `${item.routineTitle} (${item.durationMinutes} min)`).join("; ")}>
            <span>{day}</span>{daySessions.length > 0 && <i />}
          </button>;
        })}
      </div>
      <div className="calendar-session-list">
        {selectedSessions.length === 0 ? <p className="recent-empty">{selectedDay ? "No hay sesiones este día." : monthSessions.length ? "Selecciona un día con actividad para ver tus sesiones." : "Todavía no hay sesiones este mes."}</p> : selectedSessions.slice(0, 5).map((session) => <div className="recent-item" key={session.id}><span className="recent-item-icon"><Check size={15} aria-hidden="true" /></span><div className="min-w-0 flex-1"><strong>{session.routineTitle}</strong><span>{session.skill} · {session.completedExercises}/{session.totalExercises} ejercicios</span></div><span className="recent-minutes">{session.durationMinutes} min</span></div>)}
      </div>
    </section>
  );
}
