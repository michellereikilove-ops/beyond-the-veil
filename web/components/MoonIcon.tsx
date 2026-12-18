import { CONSTELLATIONS } from "@/lib/constellations";

/** The Moon drawn at its real phase (lit fraction, waxing or waning).
 * `magic` gives it a brighter glow (Today's Moon card). */
/** SVG path of the lit part of a Moon of radius 26 centred at (30, 30).
 * Northern-hemisphere view: waxing light grows from the right, waning shadow
 * grows from the right (the lit part shrinks toward the left). */
export function moonPath(fraction: number, waxing: boolean): string {
  const r = 26;
  const f = Math.min(1, Math.max(0, fraction));
  const rx = Math.abs(1 - 2 * f) * r;
  const lit = waxing ? 1 : 0;
  const sweepTerm = f > 0.5 ? lit : 1 - lit;
  return `M30 4 A${r} ${r} 0 0 ${lit} 30 56 A${rx} ${r} 0 0 ${sweepTerm} 30 4z`;
}

export function MoonIcon({ fraction, waxing, size = 56, magic = false }: {
  fraction: number; waxing: boolean; size?: number; magic?: boolean;
}) {
  const r = 26;
  const k = 1 - 2 * fraction; // terminator ellipse x-radius factor
  const rx = Math.abs(k) * r;
  const lit = waxing ? 1 : 0;
  // Lit limb half-circle + terminator half-ellipse.
  const sweepLimb = lit;
  const sweepTerm = fraction > 0.5 ? lit : 1 - lit;
  const d = `M30 4 A${r} ${r} 0 0 ${sweepLimb} 30 56 A${rx} ${r} 0 0 ${sweepTerm} 30 4z`;
  const moon = (
    <>
      <circle cx="30" cy="30" r={r} fill="#16263a" stroke="rgba(243,227,184,.35)" />
      <path d={d} fill="#f3e3b8" />
    </>
  );
  if (!magic) {
    return (
      <svg aria-hidden="true" width={size} height={size} viewBox="0 0 60 60" style={{ flex: "none", filter: "drop-shadow(0 0 10px rgba(243,227,184,.45))" }}>
        {moon}
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 60 60" style={{ flex: "none", filter: "drop-shadow(0 0 12px rgba(243,227,184,.5))" }}>
      {moon}
    </svg>
  );
}

/** The constellation of a zodiac sign, drawing itself in line by line, stars twinkling. */
export function Constellation({ sign, width = 140 }: { sign: string; width?: number | string }) {
  const c = CONSTELLATIONS[sign];
  if (!c) return null;
  return (
    <svg aria-hidden="true" width={width} height={width} viewBox="-6 -6 112 112" style={{ overflow: "visible" }}>
      {c.lines.map(([i, j], n) => (
        <line key={n} className="const-line" x1={c.stars[i][0]} y1={c.stars[i][1]} x2={c.stars[j][0]} y2={c.stars[j][1]}
          stroke="#8fd6d2" strokeWidth=".8" strokeLinecap="round" pathLength={1} style={{ animationDelay: `${0.4 + n * 0.5}s` }} />
      ))}
      {c.stars.map(([x, y, r], n) => (
        <circle key={n} className="const-star" cx={x} cy={y} r={r * 0.8} fill="#e9f6f5"
          style={{ animationDelay: `${(n * 1.3) % 5}s`, filter: "drop-shadow(0 0 3px #8fd6d2)" }} />
      ))}
    </svg>
  );
}
