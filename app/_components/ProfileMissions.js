"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export default function ProfileMissions({ supabase, userId, ready, english }) {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState(false);
  const [gankiDone, setGankiDone] = useState(null);
  const request = useRef(0);
  const tr = (es, en) => english ? en : es;

  const load = useCallback(async (claim = null) => {
    if (!userId || !ready) return;
    const id = ++request.current;
    setBusy(true);
    setError(false);
    try {
      const result = await supabase.rpc("gkg_profile_missions", { claim });
      if (result.error || !result.data) throw result.error ?? new Error("No data");
      if (id === request.current) setData(result.data);
    } catch {
      if (id === request.current) setError(true);
    } finally {
      if (id === request.current) setBusy(false);
    }
  }, [supabase, userId, ready]);

  useEffect(() => {
    setData(null);
    void load();
    return () => { request.current += 1; };
  }, [load]);

  useEffect(() => {
    if (!userId || !ready) return;
    let active = true;
    async function check() {
      try {
        const { data, error } = await supabase.rpc("gkg_ganki_daily_question", { mark: false });
        if (active && !error) setGankiDone(data === true);
      } catch {}
    }
    void check();
    window.addEventListener("ganki-question-completed", check);
    return () => { active = false; window.removeEventListener("ganki-question-completed", check); };
  }, [supabase, userId, ready]);

  const missions = data ? [
    { key: "daily", name: tr("Diarias", "Daily"), title: tr("Visita tu perfil", "Visit your profile"), xp: 25, progress: 1, goal: 1, claimed: true, next: data.next_day },
    { key: "weekly", name: tr("Semanales", "Weekly"), title: tr("Visita tu perfil en 3 días distintos de la semana", "Visit your profile on 3 different days this week"), xp: 100, progress: data.weekly_progress, goal: 3, claimed: data.weekly_claimed, next: data.next_week },
    { key: "monthly", name: tr("Mensuales", "Monthly"), title: tr("Visita tu perfil en 12 días distintos del mes", "Visit your profile on 12 different days this month"), xp: 300, progress: data.monthly_progress, goal: 12, claimed: data.monthly_claimed, next: data.next_month },
  ] : [];

  return (
    <section aria-labelledby="gkg-missions-heading" className="mx-auto w-full max-w-7xl px-4 py-8">
      <h2 id="gkg-missions-heading" className="text-2xl font-black">{tr("Misiones de XP", "XP Missions")}</h2>
      <p className="mt-1 text-sm text-white/70">{tr("Completa misiones para subir de nivel. Los periodos se reinician a medianoche, hora de Ciudad Juárez.", "Complete missions to level up. Periods reset at midnight, Ciudad Juárez time.")}</p>
      {busy && !data && <p role="status" className="mt-4">{tr("Cargando misiones…", "Loading missions…")}</p>}
      {error && (
        <div className="mt-4">
          <p role="alert">{tr("No se pudo actualizar el progreso.", "Could not update progress.")}</p>
          <button type="button" onClick={() => void load()} className="mt-2 rounded-lg border border-current px-3 py-2">{tr("Reintentar", "Retry")}</button>
        </div>
      )}
      <div className="mt-5 grid gap-4 md:grid-cols-3">
        <article className="rounded-2xl border border-white/20 bg-black/30 p-5">
          <h3 className="font-black">{tr("Diaria · Pregúntale a Ganki", "Daily · Ask Ganki")}</h3>
          <p className="my-3 text-sm">{tr("Abre Ganki y envíale una pregunta. Se reinicia a medianoche, hora de Ciudad Juárez.", "Open Ganki and send a question. Resets at midnight, Ciudad Juárez time.")}</p>
          <p role="status" className="text-sm font-bold">{gankiDone === null ? tr("Progreso no disponible", "Progress unavailable") : gankiDone ? tr("1/1 · Completada", "1/1 · Complete") : tr("0/1 · Pendiente", "0/1 · Pending")}</p>
        </article>
        {missions.map(({ key, name, title, xp, progress, goal, claimed, next }) => (
          <article key={key} className="rounded-2xl border border-white/20 bg-black/30 p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-black">{name}</h3>
              <span className="rounded-full bg-white/10 px-2 py-1 text-sm font-bold">+{xp} XP</span>
            </div>
            <p className="my-3 text-sm">{title}</p>
            <progress aria-label={title} value={Math.min(progress, goal)} max={goal} className="block h-2 w-full" style={{ accentColor: "currentColor" }} />
            <p className="mt-2 text-xs text-white/70">{Math.min(progress, goal)}/{goal} · {tr("Reinicio", "Reset")}: {new Intl.DateTimeFormat(english ? "en-US" : "es-MX", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(next + "T00:00:00Z"))}</p>
            <button type="button" disabled={claimed || busy || progress < goal || error}
              onClick={() => void load(key)} className="mt-4 w-full rounded-xl border border-current px-3 py-2 text-sm font-bold transition hover:bg-white/10 disabled:opacity-55">
              {claimed ? tr("XP acreditado", "XP credited") : progress >= goal ? tr("Reclamar XP", "Claim XP") : tr("En progreso", "In progress")}
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
