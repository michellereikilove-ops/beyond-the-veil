import { glyph } from "@/lib/glyph";

const SIGN_GLYPHS = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];
const GOLD = "#e2b65c";
export const CREAM = "#f3e3b8";
export const TEAL = "#8fd6d2";
export const ROSE = "#eaa7bd";

export interface WheelPoint { key: string; g: string; lon: number }
export interface WheelLine { key: string; from: number; to: number; col: string }
export interface NatalFrame { asc: number; mc: number; cusps: number[]; planets: WheelPoint[]; showAngles?: boolean }

/** Spread glyphs that sit too close together on a ring (degrees). */
function spread<T extends { lon: number }>(items: T[], minGap: number): (T & { at: number })[] {
  const sorted = [...items].sort((a, b) => a.lon - b.lon).map((p) => ({ ...p, at: p.lon }));
  if (sorted.length < 2) return sorted;
  for (let pass = 0; pass < 6; pass++) {
    for (let i = 0; i < sorted.length; i++) {
      const a = sorted[i];
      const b = sorted[(i + 1) % sorted.length];
      const gap = (b.at - a.at + 360) % 360;
      if (gap < minGap) {
        const push = (minGap - gap) / 2;
        a.at = (a.at - push + 360) % 360;
        b.at = (b.at + push) % 360;
      }
    }
  }
  return sorted;
}

function polar(c: number, r: number, lon: number, asc: number) {
  const a = ((lon - asc) * Math.PI) / 180;
  return { x: c - r * Math.cos(a), y: c + r * Math.sin(a) };
}

const ELEMENT_TINT = ["#e08a5c", "#8fb36b", "#8fb4d6", "#6cc4c0"]; // fire, earth, air, water (Aries, Taurus, Gemini, Cancer...)
const BG = "rgba(7,13,26,.88)";

/** Western wheel: natal inside, an optional outer ring (today's sky or another
 * person) and aspect lines between them. House numbers only, per Kat.
 * Rings from the outside: signs (tinted by element), outer planets, natal planets,
 * house numbers, then the aspect core. Each glyph sits on a small dark disc so it
 * reads cleanly, with a tick marking its exact degree. */
export function WesternWheel({ natal, outer, outerColor = TEAL, lines = [], label }: {
  natal: NatalFrame; outer?: WheelPoint[]; outerColor?: string; lines?: WheelLine[]; label: string;
}) {
  const size = 360;
  const c = size / 2;
  const asc = natal.asc;
  const R = outer
    ? { zOut: 174, zIn: 148, tIn: 118, nIn: 86, core: 64 }
    : { zOut: 174, zIn: 148, tIn: 148, nIn: 98, core: 74 };
  const inner = spread(natal.planets, 10);
  const ring = outer ? spread(outer, 10) : [];
  const cusps = natal.cusps;
  const showAngles = natal.showAngles !== false;
  const sector = (r1: number, r2: number, l1: number, l2: number) => {
    const a = polar(c, r2, l1, asc), b = polar(c, r2, l2, asc), d = polar(c, r1, l2, asc), e = polar(c, r1, l1, asc);
    return `M${a.x} ${a.y} A${r2} ${r2} 0 0 0 ${b.x} ${b.y} L${d.x} ${d.y} A${r1} ${r1} 0 0 1 ${e.x} ${e.y}z`;
  };
  const planet = (p: { key: string; g: string; lon: number; at: number }, rGlyph: number, rTick: number, tickDir: 1 | -1, col: string, prefix: string) => {
    const g = polar(c, rGlyph, p.at, asc);
    const t1 = polar(c, rTick, p.lon, asc);
    const t2 = polar(c, rTick + 6 * tickDir, p.lon, asc);
    return (
      <g key={`${prefix}-${p.key}`}>
        <line x1={t1.x} y1={t1.y} x2={t2.x} y2={t2.y} stroke={col} strokeWidth={1.4} />
        <circle cx={g.x} cy={g.y} r={9.5} fill={BG} stroke={col} strokeOpacity={0.55} strokeWidth={0.8} />
        <text x={g.x} y={g.y + 0.5} fill={col} fontSize={13} textAnchor="middle" dominantBaseline="central">{glyph(p.g)}</text>
      </g>
    );
  };

  return (
    <svg viewBox={`-14 -14 ${size + 28} ${size + 28}`} width="100%" style={{ maxWidth: 380, alignSelf: "center" }} role="img" aria-label={label}>
      <defs>
        <radialGradient id="wheelGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(52,128,140,.28)" />
          <stop offset="100%" stopColor="rgba(7,13,26,0)" />
        </radialGradient>
      </defs>
      <circle cx={c} cy={c} r={R.zOut} fill="url(#wheelGlow)" />

      {/* Signs, tinted by element */}
      {SIGN_GLYPHS.map((g, i) => {
        const p1 = polar(c, R.zIn, i * 30, asc);
        const p2 = polar(c, R.zOut, i * 30, asc);
        const mid = polar(c, (R.zIn + R.zOut) / 2, i * 30 + 15, asc);
        const tint = ELEMENT_TINT[i % 4];
        return (
          <g key={g}>
            <path d={sector(R.zIn, R.zOut, i * 30, i * 30 + 30)} fill={tint} fillOpacity={0.13} />
            <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={GOLD} strokeOpacity={0.6} strokeWidth={0.6} />
            <text x={mid.x} y={mid.y + 0.5} fill={tint} fontSize={15} textAnchor="middle" dominantBaseline="central">{glyph(g)}</text>
          </g>
        );
      })}
      <circle cx={c} cy={c} r={R.zOut} fill="none" stroke={GOLD} strokeWidth={1.2} />
      <circle cx={c} cy={c} r={R.zIn} fill="none" stroke={GOLD} strokeWidth={0.9} />

      {/* Outer planets band */}
      {outer && <circle cx={c} cy={c} r={R.tIn} fill="none" stroke={outerColor} strokeOpacity={0.5} strokeWidth={0.8} strokeDasharray="2 3" />}
      <circle cx={c} cy={c} r={R.nIn} fill="rgba(6,11,22,.35)" stroke={GOLD} strokeOpacity={0.7} strokeWidth={0.7} />
      <circle cx={c} cy={c} r={R.core} fill="rgba(6,11,22,.7)" stroke={GOLD} strokeWidth={0.7} />

      {/* House cusps and numbers */}
      {cusps.map((cu, i) => {
        const angle = showAngles && i % 3 === 0;
        const p1 = polar(c, R.core, cu, asc);
        const p2 = polar(c, angle ? R.zIn : R.tIn, cu, asc);
        const next = cusps[(i + 1) % 12];
        const midLon = cu + ((next - cu + 360) % 360) / 2;
        const n = polar(c, R.core + 10, midLon, asc);
        return (
          <g key={i}>
            <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={angle ? GOLD : "rgba(226,182,92,.35)"} strokeWidth={angle ? 1.4 : 0.6} />
            <text x={n.x} y={n.y + 0.5} fill="#c9d3dc" fontSize={10} fontWeight={600} textAnchor="middle" dominantBaseline="central">{i + 1}</text>
          </g>
        );
      })}

      {/* Aspect lines across the core */}
      {lines.map((l) => {
        const a = polar(c, R.core, l.from, asc);
        const b = polar(c, R.core, l.to, asc);
        return (
          <g key={l.key}>
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={l.col} strokeWidth={1.6} opacity={0.9} strokeLinecap="round" />
            <circle cx={a.x} cy={a.y} r={2} fill={l.col} /><circle cx={b.x} cy={b.y} r={2} fill={l.col} />
          </g>
        );
      })}

      {/* Natal planets (inner ring) and outer planets */}
      {inner.map((p) => planet(p, (R.tIn + R.nIn) / 2 - (outer ? 0 : 10), R.nIn, 1, CREAM, "n"))}
      {ring.map((p) => planet(p, (R.zIn + R.tIn) / 2, R.zIn, -1, outerColor, "o"))}

      {/* Angles */}
      {showAngles && (() => {
        const lab = (lon: number, t: string) => {
          const p = polar(c, R.zOut + 9, lon, asc);
          return <text key={t} x={p.x} y={p.y} fill={GOLD} fontSize={10} fontWeight={700} letterSpacing=".05em" textAnchor="middle" dominantBaseline="central">{t}</text>;
        };
        return <>{lab(asc, "AC")}{lab((asc + 180) % 360, "DC")}{lab(natal.mc, "MC")}{lab((natal.mc + 180) % 360, "IC")}</>;
      })()}
    </svg>
  );
}

/** North Indian chart: houses fixed, counterclockwise from the top diamond. */
const NI_CENTERS: [number, number][] = [
  [0.5, 0.25], [0.25, 0.1], [0.1, 0.25], [0.25, 0.5], [0.1, 0.75], [0.25, 0.9],
  [0.5, 0.75], [0.75, 0.9], [0.9, 0.75], [0.75, 0.5], [0.9, 0.25], [0.75, 0.1],
];

export interface HousedPoint { key: string; g: string; house: number }

export function NorthIndianChart({ natal, overlay = [], overlayColor = TEAL, label }: {
  natal: HousedPoint[]; overlay?: HousedPoint[]; overlayColor?: string; label: string;
}) {
  const W = 320;
  const cells = new Map<number, { g: string; col: string; k: string }[]>();
  for (let h = 1; h <= 12; h++) cells.set(h, []);
  natal.forEach((p) => cells.get(p.house)!.push({ g: p.g, col: CREAM, k: `n${p.key}` }));
  overlay.forEach((p) => cells.get(p.house)!.push({ g: p.g, col: overlayColor, k: `o${p.key}` }));

  return (
    <svg viewBox={`0 0 ${W} ${W}`} width="100%" style={{ maxWidth: 360, alignSelf: "center" }} role="img" aria-label={label}>
      <rect x={1} y={1} width={W - 2} height={W - 2} fill="rgba(6,11,22,.55)" stroke={GOLD} strokeWidth={1.2} rx={4} />
      <g stroke={GOLD} strokeWidth={0.8} fill="none">
        <line x1={0} y1={0} x2={W} y2={W} />
        <line x1={W} y1={0} x2={0} y2={W} />
        <polygon points={`${W / 2},1 ${W - 1},${W / 2} ${W / 2},${W - 1} 1,${W / 2}`} />
      </g>
      {NI_CENTERS.map(([fx, fy], i) => {
        const h = i + 1;
        const rows = cells.get(h)!;
        const cx = fx * W;
        const cy = fy * W;
        const small = ![1, 4, 7, 10].includes(h);
        const perRow = small ? 2 : 3;
        return (
          <g key={h}>
            <text x={cx} y={cy - (small ? 16 : 26)} fill="#c9d3dc" fontSize={11} fontWeight={600} textAnchor="middle" dominantBaseline="central">{h}</text>
            {rows.map((r, j) => {
              const row = Math.floor(j / perRow);
              const col = j % perRow;
              const count = Math.min(perRow, rows.length - row * perRow);
              const x = cx + (col - (count - 1) / 2) * 20;
              const y = cy + row * 20 - (small ? 0 : 4);
              return (
                <g key={r.k}>
                  <circle cx={x} cy={y} r={9.5} fill={BG} stroke={r.col} strokeOpacity={0.55} strokeWidth={0.8} />
                  <text x={x} y={y + 0.5} fill={r.col} fontSize={13} textAnchor="middle" dominantBaseline="central">{glyph(r.g)}</text>
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

/** House (1-12) of a longitude for any cusp list. */
export function houseOf(lon: number, cusps: number[]): number {
  for (let i = 0; i < 12; i++) {
    const start = cusps[i];
    const span = (cusps[(i + 1) % 12] - start + 360) % 360;
    if ((lon - start + 360) % 360 < span) return i + 1;
  }
  return 12;
}
