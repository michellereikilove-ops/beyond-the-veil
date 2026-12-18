"use client";

import { useEffect, useState } from "react";
import { loadJournal } from "@/lib/journal";

const DAYS = 14;

/** The last two weeks as a small constellation: a gold star for each day you wrote or shared the sky,
 * joined by a line when days run together (Kat, 2026-12-18). */
export function StarStreak({ today, refreshKey = 0 }: { today: string; refreshKey?: number }) {
  const [written, setWritten] = useState<Set<string> | null>(null);
  useEffect(() => {
    loadJournal().then((all) => setWritten(new Set(Object.values(all).filter((e) => e.text?.trim() || e.evening?.trim() || e.shared).map((e) => e.date))))
      .catch(() => setWritten(new Set()));
  }, [refreshKey]);
  if (!written) return null;

  const base = new Date(today + "T12:00:00Z");
  const days = Array.from({ length: DAYS }, (_, i) => {
    const d = new Date(base); d.setUTCDate(base.getUTCDate() - (DAYS - 1 - i));
    return d.toISOString().slice(0, 10);
  });
  const lit = days.map((d) => written.has(d));
  let streak = 0;
  for (let i = DAYS - 1; i >= 0 && lit[i]; i--) streak++;
  const pts = days.map((_, i) => ({ x: 10 + i * (300 / (DAYS - 1)), y: 22 + 10 * Math.sin(i * 1.3) }));

  return (
    <section aria-labelledby="st-h" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, textAlign: "center" }}>
      <p id="st-h" className="sr-only">Your constellation</p>
      <svg viewBox="0 0 320 44" style={{ width: "100%", maxWidth: 420, height: 56, overflow: "visible" }}
        role="img" aria-label={`You reflected on ${lit.filter(Boolean).length} of the last ${DAYS} days.`}>
        {pts.slice(1).map((p, i) => lit[i] && lit[i + 1] && (
          <line key={i} x1={pts[i].x} y1={pts[i].y} x2={p.x} y2={p.y} stroke="#e2b65c" strokeWidth="1" opacity=".7" />
        ))}
        {pts.map((p, i) => lit[i] ? (
          <path key={i} transform={`translate(${p.x} ${p.y})`} d="M0,-6 L1.6,-1.6 6,0 1.6,1.6 0,6 -1.6,1.6 -6,0 -1.6,-1.6Z"
            fill="#f3d48f" style={{ filter: "drop-shadow(0 0 4px rgba(243,212,143,.9))" }} />
        ) : (
          <circle key={i} cx={p.x} cy={p.y} r="1.6" fill="rgba(159,176,191,.5)" />
        ))}
      </svg>
      <p className="muted" style={{ margin: 0, font: "400 12px var(--body)" }}>
        {streak > 1 ? `${streak} days in a row` : streak === 1 ? "You reflected today" : "Each day you reflect adds a star"}
      </p>
    </section>
  );
}
