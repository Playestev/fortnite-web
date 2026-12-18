"use client";

import { useEffect, useState } from "react";
import { gkgSeasonAt } from "./gkgSeason.mjs";

const themeKey = "gkg-shop-theme";
const themeEvent = "gkg-shop-theme-change";

function normalizeSeason(value, available) {
  return value === "default" ? "default" : available;
}

export function useSeasonTheme() {
  const [selection, setSelection] = useState({ season: "default", available: "default" });
  useEffect(() => {
    let preference;
    const sync = (event) => {
      if (event?.type === themeEvent) {
        preference = event.detail;
      } else {
        if (event?.type === "storage" && event.key && event.key !== themeKey) return;
        try { preference = window.localStorage.getItem(themeKey); } catch {}
      }
      const available = gkgSeasonAt();
      const season = normalizeSeason(preference, available);
      setSelection((previous) =>
        previous.season === season && previous.available === available ? previous : { season, available }
      );
    };
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener(themeEvent, sync);
    window.addEventListener("focus", sync);
    const clock = window.setInterval(sync, 15000);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(themeEvent, sync);
      window.removeEventListener("focus", sync);
      window.clearInterval(clock);
    };
  }, []);
  return [selection.season, (value) => {
    const available = gkgSeasonAt();
    const next = normalizeSeason(value, available);
    setSelection({ season: next, available });
    try { window.localStorage.setItem(themeKey, next); } catch {}
    window.dispatchEvent(new CustomEvent(themeEvent, { detail: next }));
  }, selection.available];
}

export function NovemberThemeSync() {
  const [season] = useSeasonTheme();
  useEffect(() => {
    document.documentElement.dataset.gkgSeason = season === "default" ? "classic" : season;
    return () => { delete document.documentElement.dataset.gkgSeason; };
  }, [season]);
  return <>
    <style>{`
      :root { --gkg-session-ink:#16834e; }
      html[data-gkg-season="christmas"] { --gkg-session-ink:#b82949; }
      html[data-gkg-season="november"] { --gkg-session-ink:#b2532b; }
      html[data-gkg-season="newyear"] { --gkg-session-ink:#9a6617; --gkg-gold:#ffdd7a; --gkg-gold-dark:#1e1607; --gkg-gold-edge:#9a7535; }
      img[src="/gkg-close-icon.png"] { content:url("/gkg-icons/cerrar.svg"); }
      img[src="/gankergames-profile-icon.png"] { content:url("/gkg-icons/perfil.svg"); }
      html[data-gkg-season="christmas"] [data-gkg-avatar-status="online"] { border-color:#4fff8b !important; box-shadow:0 0 0 1px #4fff8b,0 0 19px #27ff72a3 !important; }
      html[data-gkg-season="christmas"] [data-gkg-avatar-status="online"] [data-presence-ring] { outline:2px solid #4fff8b; outline-offset:2px; }
      html[data-gkg-season="christmas"] [data-gkg-status="online"] { border-color:#4fff8b !important; color:#b4ffc5 !important; }
      html[data-gkg-season="christmas"] [data-gkg-status="online"] .gkg-presence-dot { background:#4fff8b !important; }
      html[data-gkg-season="newyear"] body { background:#161105; }
      html[data-gkg-season="newyear"] :is(main[data-gkg-theme],main[data-shop-theme]) { background:radial-gradient(ellipse at 52% 0,#5b4215,transparent 43%),linear-gradient(#1c160a,#100d08 60%,#080706); color:#fff7e0; }
      html[data-gkg-season="newyear"] img:is([src*="gankergames-header-logo"],[src*="gankergames-logo"],[src*="ganker-logo"],[src*="ganki-logo"]) { filter:sepia(1) saturate(2.7) hue-rotate(2deg) brightness(1.35) drop-shadow(0 0 7px #eeb74174); }
      html[data-gkg-season="newyear"] :is([class*="text-[#63ff9b]"],[class*="text-[#67ff9a]"],[class*="text-[#1eff7a]"],[class*="text-[#7dffae]"],[class*="text-[#aaf7c4]"]) { color:var(--gkg-gold); }
      html[data-gkg-season="newyear"] :is([class*="border-[#1eff7a]"],[class*="border-[#63ff9b]"],[class*="border-[#8cff9f]"],[class*="border-[#24643f]"],[class*="border-[#255239]"],[class*="border-[#1d4a2d]"]) { border-color:var(--gkg-gold-edge); }
      html[data-gkg-season="newyear"] :is([class*="bg-[#07140f]"],[class*="bg-[#021509]"],[class*="bg-[#020804]"],[class*="bg-[#0b1f15]"],[class*="bg-[#040804]"],[class*="bg-[#081b11]"],[class*="bg-[rgba(3,16,9,"],[class*="bg-[rgba(4,18,13,"]) { background-color:var(--gkg-gold-dark); }
      html[data-gkg-season="newyear"] :is([class~="bg-[#15d863]"],[class~="bg-[#1eff7a]"],[class~="bg-[#63ff9b]"]) { background-color:#f1c459; color:#1d1306; }
      html[data-gkg-season="newyear"] :is([class*="#06240f_0%"],[class*="135deg,#16e83d"],[class*="135deg,#0d2418"],[class*="rgba(0,255,102,0.10)"]):not(main) { background-image:linear-gradient(135deg,#584419,#1b1307); }
      html[data-gkg-season="newyear"] :is([class*="shadow-"][class*="rgba(21,255,98"],[class*="shadow-"][class*="rgba(30,255,122"]) { box-shadow:0 6px 24px #9d6e2a50; }
      html[data-gkg-season="newyear"] .gkg-season-picker { color:var(--gkg-gold); border-color:var(--gkg-gold-edge); background:#281c08; }
      .gkg-gold-stars { position:fixed; inset:0; z-index:39; overflow:hidden; pointer-events:none; }
      .gkg-gold-stars > i { position:absolute; top:-8%; animation:gkgGoldFall var(--fall) linear infinite; animation-delay:var(--delay); }
      .gkg-gold-stars svg { display:block; color:#ffe69a; filter:drop-shadow(0 0 4px #ffc64b); animation:gkgGoldTwinkle var(--twinkle) ease-in-out infinite alternate; animation-delay:var(--delay); }
      @keyframes gkgGoldFall { to { transform:translate3d(var(--drift),116dvh,0) rotate(106deg); } }
      @keyframes gkgGoldTwinkle { from { opacity:.18; scale:.6; } to { opacity:.86; scale:1.17; } }
      @media(prefers-reduced-motion:reduce) { .gkg-gold-stars > i { top:var(--resting); } .gkg-gold-stars > i,.gkg-gold-stars svg { animation:none; opacity:.45; } }
    `}</style>
    {season === "christmas" && <div className="gkg-christmas-snow" aria-hidden="true">
    {Array.from({ length: 28 }, (_, index) => (
      <span key={index} style={{
        left: `${(index * 37 + 3) % 100}%`,
        fontSize: `${9 + (index * 7) % 13}px`,
        animationDuration: `${10 + index % 9}s`,
        animationDelay: `-${index * 1.63}s`,
        "--snow-drift": index % 2 ? "50px" : "-42px",
      }}>❄</span>
    ))}
    </div>}
    {season==="newyear"&&<div className="gkg-gold-stars" aria-hidden="true">{Array.from({length:25},(_,i)=><i key={i} style={{left:`${(i*31+7)%100}%`,"--fall":`${11+i%10}s`,"--delay":`-${i*1.71}s`,"--twinkle":`${1.25+i%5*.23}s`,"--drift":i%2?"50px":"-38px","--resting":`${(i*19+8)%97}%`}}>
      <svg viewBox="0 0 24 24" width={7+i*7%15} height={7+i*7%15} aria-hidden="true"><path fill="currentColor" d="M12 0l2.5 9.5L24 12l-9.5 2.5L12 24l-2.5-9.5L0 12l9.5-2.5z"/><path fill="#fffbe4" d="M12 6l1.4 4.6L18 12l-4.6 1.4L12 18l-1.4-4.6L6 12l4.6-1.4z"/></svg>
    </i>)}</div>}
  </>;
}

export function useNovemberTheme() {
  return useSeasonTheme();
}

export function NovemberSwitch({ active, onToggle, english = false }) {
  const [, , available] = useSeasonTheme();
  if (available === "default") return null;
  const enabled = active === available;
  const christmas = available === "christmas";
  const newyear = available === "newyear";
  return (
    <div className="relative z-10 flex justify-center px-3 py-3">
      <button type="button" role="switch" aria-checked={enabled}
        onClick={() => onToggle(enabled ? "default" : available)}
        className="gkg-season-picker cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4">
        <span aria-hidden="true">{newyear?"✦":christmas ? "❄️" : "🍂"}</span>
        <span>{newyear?(english?"New Year theme":"Tema de Año Nuevo"):christmas
          ? (english ? "Christmas theme" : "Tema de Navidad")
          : (english ? "November theme" : "Tema de noviembre")}</span>
        <span aria-hidden="true" className="inline-flex h-4 w-8 items-center rounded-full p-0.5"
          style={{ justifyContent: enabled ? "flex-end" : "flex-start", background: enabled ? (newyear?"#bd8921":christmas ? "#bd2644" : "#ed853c") : "#42564b" }}>
          <span className="h-3 w-3 rounded-full bg-white" />
        </span>
      </button>
    </div>
  );
}

export function NovemberBackdrop() {
  return (
    <>
      <style>{`
        main[data-gkg-theme="november"] { isolation:isolate; background:linear-gradient(180deg,#1b0d08,#0b0706 65%,#050404); }
        [data-gkg-theme="november"] img:is([src="/gankergames-header-logo.png"],[src="/gankergames-profile-icon.png"],[src="/gankergames-logo.png"]) {
          filter: hue-rotate(-100deg) saturate(.88) brightness(1.2);
        }
        [data-gkg-theme="november"] :is([class*="border-[#8cff9f]"],[class*="border-[#b4ffc0]"]) {
          border-color:#ed8a50;
        }
        [data-gkg-theme="november"] [class*="135deg,#0d2418"] {
          background-image:linear-gradient(135deg,#482319,#21110e);
        }
        [data-gkg-theme="november"] [class*="rgba(22,232,61,0.28)"] {
          background-image:radial-gradient(circle at 30% 30%,#9c492d,#25120e 72%);
        }
        [data-gkg-theme="november"] :is([class*="shadow-"][class*="rgba(21,255,98"],[class*="shadow-"][class*="rgba(30,255,122"]):not(img) {
          box-shadow:0 0 0 2px #f4814126,0 0 21px #c7554045;
        }
        [data-gkg-theme="november"] :is([class*="text-[#63ff9b]"],[class*="text-[#67ff9a]"],[class*="text-[#1eff7a]"]) { color:#ffb47d; }
        [data-gkg-theme="november"] :is([class*="border-[#1eff7a]"],[class*="border-[#67ff9a]"],[class*="border-[#63ff9b]"],[class*="border-[#0f3d22]"]) { border-color:#82432a; }
        [data-gkg-theme="november"] :is([class*="bg-[#021509]"],[class*="bg-[#020804]"],[class*="bg-[#07140f]"],[class*="bg-[#04140b]"],[class*="bg-[#08140f]"],[class*="bg-[#04120d]"],[class*="bg-[#0b1f15]"],[class*="bg-[#021109]"],[class*="bg-[#001207]"]) { background-color:#1c100d; }
        [data-gkg-theme="november"] :is([class~="bg-[#1eff7a]"],[class~="bg-[#15d863]"],[class~="bg-[#63ff9b]"]) { background-color:#f58a42; }
        [data-gkg-theme="november"] :is([class^="bg-[#1eff7a]/"],[class*=" bg-[#1eff7a]/"]) { background-color:#e68a4426; }
        [data-gkg-theme="november"] [class*="hover:bg-[#1eff7a]/"]:hover { background-color:#e68a4433; }
        [data-gkg-theme="november"] [class*="bg-[rgba(3,16,9,0.92)]"] {
          background:linear-gradient(180deg,#281610,#170c09);
        }
        [data-gkg-theme="november"] .gkg-november-notifications button:has(svg) {
          background-color:#24130e;
          border-color:#82432a;
          color:#ffb47d;
        }
        [data-gkg-theme="november"] .gkg-november-notifications button:has(svg):hover {
          background-color:#3d2116;
          border-color:#ed8a50;
        }
        [data-gkg-theme="november"] :is(button,a):is([class~="bg-[#1eff7a]"],[class~="bg-[#15d863]"],[class~="bg-[#63ff9b]"]) { color:#241109; }
        [data-gkg-theme="november"] [class*="#06240f_0%"] { background-image:linear-gradient(145deg,#502015,#190d0a 75%); }
        [data-gkg-theme="november"] [class*="[background-image:linear-gradient(rgba(30,255,122"] { opacity:0; }
        [data-gkg-theme="november"] [class*="shadow-"][class*="rgba(21,216,99"]:not(img) { box-shadow:0 6px 22px #a3462638; }
        .gkg-site-leaves { position:fixed; inset:0; z-index:-1; overflow:hidden; pointer-events:none; }
        .gkg-site-leaves svg { position:absolute; top:-36px; opacity:.6; animation:gkgSiteLeafFall linear infinite; }
        @keyframes gkgSiteLeafFall { from { transform:translate3d(0,-4vh,0) rotate(-35deg); } to { transform:translate3d(var(--leaf-drift),115vh,0) rotate(315deg); } }
        @media(prefers-reduced-motion:reduce) {
          .gkg-site-leaves svg { animation:none; }
          .gkg-site-leaves svg:nth-child(3n+1) { top:19%; }
          .gkg-site-leaves svg:nth-child(3n+2) { top:49%; }
          .gkg-site-leaves svg:nth-child(3n) { top:82%; }
        }
      `}</style>
      <div className="gkg-site-leaves" aria-hidden="true">
        {Array.from({ length: 16 }, (_, i) => (
          <svg key={i} viewBox="0 0 40 40" style={{
            left: `${(i * 37 + 4) % 100}%`, width: `${13 + (i * 7) % 17}px`,
            color: ["#ff943d", "#d4482e", "#f5b35d", "#ad3629"][i % 4],
            animationDuration: `${13 + i % 7}s`, animationDelay: `-${i * 1.73}s`,
            "--leaf-drift": i % 2 ? "64px" : "-52px",
          }}>
            <path fill="currentColor" d="M18 33C8 30 5 24 5 17l8 2L11 8l8 5L24 2l4 11 8-3-3 10 5-1c-2 9-9 14-20 14Z" />
            <path d="M15 38c6-7 8-12 10-23" fill="none" stroke="#642619" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        ))}
      </div>
    </>
  );
}
