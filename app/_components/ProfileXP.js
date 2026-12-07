"use client";

import { useEffect, useState } from "react";

const XP_PER_LEVEL = 500;
const MAX_LEVEL = 100;

export default function ProfileXP({ supabase, userId, ready, firstName, lastName, username, avatar, english }) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!ready || !userId) return;
    let active = true;
    async function claim() {
      try {
        const { data, error } = await supabase.rpc("gkg_claim_profile_xp");
        if (active && !error && typeof data === "number") {
          setResult({ userId, xp: Math.min(49500, Math.max(0, data)) });
        }
      } catch {
        // An XP outage must not prevent the profile from opening.
      }
    }
    void claim();
    window.addEventListener("focus", claim);
    return () => {
      active = false;
      window.removeEventListener("focus", claim);
    };
  }, [supabase, userId, ready, firstName, lastName, username, avatar]);

  if (!ready || !userId || result?.userId !== userId) return null;
  const xp = result.xp;
  const level = Math.min(MAX_LEVEL, 1 + Math.floor(xp / XP_PER_LEVEL));
  const maxed = level === MAX_LEVEL;
  const progress = maxed ? XP_PER_LEVEL : xp % XP_PER_LEVEL;
  return (
    <section aria-label={english ? "Experience progress" : "Progreso de experiencia"}
      className="mt-4 max-w-md rounded-2xl border border-[#1eff7a]/35 bg-[#021509] px-4 py-3 text-white">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-black">{english ? "Level" : "Nivel"} {level}</span>
        <span className="text-xs font-bold text-[#63ff9b]">{xp.toLocaleString(english ? "en-US" : "es-MX")} XP</span>
      </div>
      <div role="progressbar" aria-label={english ? "XP to next level" : "XP para el siguiente nivel"}
        aria-valuemin={0} aria-valuemax={XP_PER_LEVEL} aria-valuenow={progress}
        className="mt-2 h-2 overflow-hidden rounded-full bg-white/15">
        <div className="h-full rounded-full bg-[#1eff7a]" style={{ width: `${progress / XP_PER_LEVEL * 100}%` }} />
      </div>
      <p className="mt-1.5 text-xs text-zinc-300">
        {maxed ? (english ? "Max level" : "Nivel máximo")
          : english ? `${XP_PER_LEVEL - progress} XP to level ${level + 1}`
          : `Faltan ${XP_PER_LEVEL - progress} XP para el nivel ${level + 1}`}
      </p>
    </section>
  );
}
