"use client";

import { useEffect, useState } from "react";
import { Constellation, moonPath } from "@/components/MoonIcon";
import { glyph, SIGN_GLYPH } from "@/lib/glyph";
import { moonPull } from "@/lib/moonPhase";
import type { TodayReading } from "@/lib/types";

/** Moon today: a large Moon that moves into today's phase, its sign's constellation
 * behind it, sign / house / timing, and one line on the Moon's pull on the Self. */
export function MoonCard({ r }: { r: TodayReading }) {
  const m = r.moon;
  const house = r.transits.find((t) => t.key === "moon");
  const pull = moonPull(m.phase, house?.house_number);
  // detail[0] is "66% lit · waxing · entered Aries Dec 17 8:34 AM"; keep only the timing parts.
  const timing = [m.detail[0]?.split(" · ").slice(2).join(" · "), ...m.detail.slice(1)]
    .filter((d) => d && !d.startsWith("Nakshatra"));
  return (
    <section className="card" aria-labelledby="mo-h" style={{ gap: 12, padding: "18px 18px 20px", alignItems: "center", textAlign: "center", position: "relative", overflow: "hidden" }}>
      {/* Phase, then day and date, lead the card above the Moon (Kat, 2026-12-18). */}
      <h2 id="mo-h" aria-label={`Moon today: ${m.phase} in ${m.sign}`} style={{ margin: 0, font: "600 26px/1.1 var(--display)", color: "var(--cream)" }}>{m.phase}</h2>
      <p style={{ margin: 0, font: "600 12px var(--body)", letterSpacing: ".16em", textTransform: "uppercase", color: "var(--gold)" }}>
        {r.weekday} · {r.date_label}
      </p>
      {/* The Moon's pull on the Self, above the Moon (Kat, 2026-12-18). */}
      {pull && <p style={{ margin: "2px 0 6px", font: "italic 500 20px/1.35 var(--display)", color: "var(--gold-light)", textShadow: "0 0 18px rgba(226,182,92,.35)" }}>{pull}</p>}
      <div style={{ position: "relative", width: "72%", maxWidth: 260, aspectRatio: "1", display: "flex", alignItems: "center", justifyContent: "center" }}>
        {/* The Moon's sign written in the stars, drawing itself in behind the Moon. */}
        <span title={`${m.sign} constellation`} style={{ position: "absolute", inset: "-22%", opacity: 0.55, pointerEvents: "none" }}>
          <Constellation sign={m.sign} width="100%" />
        </span>
        <PhaseMoon fraction={m.illumination} waxing={m.waxing} />
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 6 }}>
        <Chip label="Sign"><span aria-hidden="true" style={{ color: "#8fd6d2", marginRight: 5 }}>{glyph(SIGN_GLYPH[m.sign] ?? "")}</span>{m.sign}</Chip>
        {house && <Chip label="House"><b style={{ color: "var(--gold-light)", marginRight: 5 }}>{house.house_number}</b>{house.house.split(" ").slice(1).join(" ")}</Chip>}
        {m.nakshatra && <Chip label="Nakshatra">{m.nakshatra.name}</Chip>}
      </div>
      {timing.length > 0 && (
        <p style={{ margin: 0, font: "400 12px/1.5 var(--body)", color: "var(--soft)" }}>
          {timing.map((d, i) => <span key={i} style={{ display: "block" }}>{d[0].toUpperCase() + d.slice(1)}</span>)}
        </p>
      )}
    </section>
  );
}

/** The Moon moving into today's phase: waxing Moons fill with light from new,
 * waning Moons fill with shadow from full, so the movement matches the sky. */
function PhaseMoon({ fraction, waxing }: { fraction: number; waxing: boolean }) {
  const start = waxing ? 0 : 1;
  const [f, setF] = useState(start);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setF(fraction); return; }
    const from = waxing ? 0 : 1;
    const t0 = performance.now();
    const ms = 2600;
    let raf = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / ms);
      const ease = 1 - Math.pow(1 - t, 3);
      setF(from + (fraction - from) * ease);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [fraction, waxing]);
  return (
    <svg aria-hidden="true" viewBox="0 0 60 60" width="100%" style={{ position: "relative", filter: "drop-shadow(0 0 18px rgba(243,227,184,.45))" }}>
      <defs>
        <radialGradient id="moon-lit" cx="40%" cy="38%" r="70%">
          <stop offset="0%" stopColor="#fbf2d6" />
          <stop offset="100%" stopColor="#e9d6a4" />
        </radialGradient>
      </defs>
      <circle cx="30" cy="30" r="26" fill="#13223a" stroke="rgba(243,227,184,.3)" strokeWidth=".4" />
      <path d={moonPath(f, waxing)} fill="url(#moon-lit)" />
    </svg>
  );
}

function Chip({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <span title={label} style={{ display: "inline-flex", alignItems: "center", padding: "4px 10px", borderRadius: 999,
      border: "1px solid rgba(226,182,92,.3)", background: "rgba(6,11,22,.5)", font: "500 13px var(--body)", color: "var(--cream)", whiteSpace: "nowrap" }}>
      {children}
    </span>
  );
}
