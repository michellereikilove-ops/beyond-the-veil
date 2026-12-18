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

/** Western wheel: natal inside, an optional outer ring (today's sky or another
 * person) and aspect lines between them. House numbers only, per Kat. */
export function WesternWheel({ natal, outer, outerColor = TEAL, lines = [], label }: {
  natal: NatalFrame; outer?: WheelPoint[]; outerColor?: string; lines?: WheelLine[]; label: string;
}) {
  const size = 340;
  const c = size / 2;
  const asc = natal.asc;
  const R = { zOut: 166, zIn: 142, tIn: 116, hIn: 96, core: 58 };
  const inner = spread(natal.planets, 9);
  const ring = outer ? spread(outer, 9) : [];
  const cusps = natal.cusps;

  return (
    <svg viewBox={`0 0 ${size} ${size}`} width="100%" style={{ maxWidth: 360, alignSelf: "center" }} role="img" aria-label={label}>
      <defs>
        <radialGradient id="wheelGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(52,128,140,.25)" />
          <stop offset="100%" stopColor="rgba(7,13,26,0)" />
        </radialGradient>
      </defs>
      <circle cx={c} cy={c} r={R.zOut} fill="url(#wheelGlow)" stroke={GOLD} strokeWidth={1} />
      <circle cx={c} cy={c} r={R.zIn} fill="none" stroke={GOLD} strokeWidth={0.8} />
      {outer && <circle cx={c} cy={c} r={R.tIn} fill="none" stroke={outerColor} strokeOpacity={0.45} strokeWidth={0.7} strokeDasharray="2 3" />}
      <circle cx={c} cy={c} r={R.hIn} fill="none" stroke={GOLD} strokeWidth={0.6} />
      <circle cx={c} cy={c} r={R.core} fill="rgba(6,11,22,.55)" stroke={GOLD} strokeWidth={0.5} />

      {SIGN_GLYPHS.map((g, i) => {
        const p1 = polar(c, R.zIn, i * 30, asc);
        const p2 = polar(c, R.zOut, i * 30, asc);
        const mid = polar(c, (R.zIn + R.zOut) / 2, i * 30 + 15, asc);
        return (
          <g key={g}>
            <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={GOLD} strokeWidth={0.6} />
            <text x={mid.x} y={mid.y} fill={GOLD} fontSize={13} textAnchor="middle" dominantBaseline="central">{glyph(g)}</text>
          </g>
        );
      })}

      {cusps.map((cu, i) => {
        const angle = natal.showAngles !== false && i % 3 === 0;
        const p1 = polar(c, R.core, cu, asc);
        const p2 = polar(c, angle ? R.zIn : R.hIn, cu, asc);
        const next = cusps[(i + 1) % 12];
        const midLon = cu + ((next - cu + 360) % 360) / 2;
        const n = polar(c, (R.core + R.hIn) / 2 - 8, midLon, asc);
        return (
          <g key={i}>
            <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={angle ? GOLD : "rgba(226,182,92,.45)"} strokeWidth={angle ? 1.1 : 0.6} />
            <text x={n.x} y={n.y} fill="#9fb0bf" fontSize={9} textAnchor="middle" dominantBaseline="central">{i + 1}</text>
          </g>
        );
      })}

      {lines.map((l) => {
        const a = polar(c, R.core, l.from, asc);
        const b = polar(c, R.core, l.to, asc);
        return <line key={l.key} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={l.col} strokeWidth={1.2} opacity={0.85} />;
      })}

      {inner.map((p) => {
        const g = polar(c, (R.hIn + R.core) / 2 + 9, p.at, asc);
        const t1 = polar(c, R.hIn, p.lon, asc);
        const t2 = polar(c, R.hIn - 5, p.lon, asc);
        return (
          <g key={`n-${p.key}`}>
            <line x1={t1.x} y1={t1.y} x2={t2.x} y2={t2.y} stroke={CREAM} strokeWidth={1} />
            <text x={g.x} y={g.y} fill={CREAM} fontSize={13} textAnchor="middle" dominantBaseline="central">{glyph(p.g)}</text>
          </g>
        );
      })}

      {ring.map((p) => {
        const g = polar(c, (R.zIn + R.tIn) / 2, p.at, asc);
        const t1 = polar(c, R.zIn, p.lon, asc);
        const t2 = polar(c, R.zIn - 5, p.lon, asc);
        return (
          <g key={`o-${p.key}`}>
            <line x1={t1.x} y1={t1.y} x2={t2.x} y2={t2.y} stroke={outerColor} strokeWidth={1} />
            <text x={g.x} y={g.y} fill={outerColor} fontSize={13} textAnchor="middle" dominantBaseline="central">{glyph(p.g)}</text>
          </g>
        );
      })}

      {natal.showAngles !== false && (() => {
        const ac = polar(c, R.zOut, asc, asc);
        const mc = polar(c, R.zOut - 4, natal.mc, asc);
        return (
          <>
            <text x={ac.x - 4} y={ac.y - 8} fill={GOLD} fontSize={9} textAnchor="end">AC</text>
            <text x={mc.x + 6} y={mc.y - 4} fill={GOLD} fontSize={9}>MC</text>
          </>
        );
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
        const perRow = small ? 3 : 4;
        return (
          <g key={h}>
            <text x={cx} y={cy - (small ? 14 : 22)} fill="#9fb0bf" fontSize={10} textAnchor="middle">{h}</text>
            {rows.map((r, j) => {
              const row = Math.floor(j / perRow);
              const col = j % perRow;
              const count = Math.min(perRow, rows.length - row * perRow);
              const x = cx + (col - (count - 1) / 2) * 15;
              const y = cy + row * 15 - (small ? 2 : 4);
              return <text key={r.k} x={x} y={y} fill={r.col} fontSize={13} textAnchor="middle" dominantBaseline="central">{glyph(r.g)}</text>;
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
