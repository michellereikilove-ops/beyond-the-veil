import { glyph } from "@/lib/glyph";
import type { AspectRow, Planet, TodayReading, TransitRow } from "@/lib/types";

const SIGN_GLYPHS = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];
const GOLD = "#e2b65c";
const CREAM = "#f3e3b8";
const TEAL = "#8fd6d2";

/** Spread glyphs that sit too close together on a ring (degrees). */
function spread<T extends { lon: number }>(items: T[], minGap: number): (T & { at: number })[] {
  const sorted = [...items].sort((a, b) => a.lon - b.lon).map((p) => ({ ...p, at: p.lon }));
  for (let pass = 0; pass < 6; pass++) {
    for (let i = 0; i < sorted.length; i++) {
      const a = sorted[i];
      const b = sorted[(i + 1) % sorted.length];
      if (sorted.length < 2) break;
      let gap = (b.at - a.at + 360) % 360;
      if (i === sorted.length - 1 && gap === 0) continue;
      if (gap < minGap) {
        const push = (minGap - gap) / 2;
        a.at = (a.at - push + 360) % 360;
        b.at = (b.at + push) % 360;
      }
    }
  }
  return sorted;
}

function polar(cx: number, cy: number, r: number, lon: number, asc: number) {
  const a = ((lon - asc) * Math.PI) / 180;
  return { x: cx - r * Math.cos(a), y: cy + r * Math.sin(a) };
}

function aspectTargets(a: AspectRow) {
  // Title forms: "Moon opposite your natal Sun", "Sun trine Jupiter in the sky".
  const m = a.title.match(/^(\w+) \w+ your natal (\w+)$/);
  return m ? { transit: m[1], natal: m[2] } : null;
}

export function WesternBiWheel({ reading }: { reading: TodayReading }) {
  const size = 340;
  const c = size / 2;
  const asc = reading.natal.ascendant.lon;
  const R = { zOut: 166, zIn: 142, tIn: 116, hIn: 96, nIn: 66, core: 58 };
  const natal = spread(reading.natal.planets, 9);
  const sky = spread(reading.transits as (TransitRow & { lon: number })[], 9);
  const cusps = reading.natal.cusps;
  const natalByName = new Map(reading.natal.planets.map((p) => [p.name, p.lon] as const));
  natalByName.set("Ascendant", asc);
  natalByName.set("Midheaven", reading.natal.midheaven.lon);
  const skyByName = new Map(reading.transits.map((t) => [t.name, t.lon] as const));
  const lines = reading.aspects
    .map((a) => {
      const t = aspectTargets(a);
      if (!t) return null;
      const from = skyByName.get(t.transit);
      const to = natalByName.get(t.natal);
      if (from === undefined || to === undefined) return null;
      return { from, to, col: a.col, key: a.title };
    })
    .filter(Boolean) as { from: number; to: number; col: string; key: string }[];

  return (
    <svg viewBox={`0 0 ${size} ${size}`} width="100%" style={{ maxWidth: 360, alignSelf: "center" }} role="img"
      aria-label={`Your natal chart with today's planets around it. Ascendant ${reading.natal.ascendant.dms}.`}>
      <defs>
        <radialGradient id="wheelGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(52,128,140,.25)" />
          <stop offset="100%" stopColor="rgba(7,13,26,0)" />
        </radialGradient>
      </defs>
      <circle cx={c} cy={c} r={R.zOut} fill="url(#wheelGlow)" stroke={GOLD} strokeWidth={1} />
      <circle cx={c} cy={c} r={R.zIn} fill="none" stroke={GOLD} strokeWidth={0.8} />
      <circle cx={c} cy={c} r={R.tIn} fill="none" stroke="rgba(143,214,210,.45)" strokeWidth={0.7} strokeDasharray="2 3" />
      <circle cx={c} cy={c} r={R.hIn} fill="none" stroke={GOLD} strokeWidth={0.6} />
      <circle cx={c} cy={c} r={R.core} fill="rgba(6,11,22,.55)" stroke={GOLD} strokeWidth={0.5} />

      {/* zodiac band */}
      {SIGN_GLYPHS.map((g, i) => {
        const start = i * 30;
        const p1 = polar(c, c, R.zIn, start, asc);
        const p2 = polar(c, c, R.zOut, start, asc);
        const mid = polar(c, c, (R.zIn + R.zOut) / 2, start + 15, asc);
        return (
          <g key={g}>
            <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={GOLD} strokeWidth={0.6} />
            <text x={mid.x} y={mid.y} fill={GOLD} fontSize={13} textAnchor="middle" dominantBaseline="central">{glyph(g)}</text>
          </g>
        );
      })}

      {/* house cusps and numbers (numbers only, per Kat) */}
      {cusps.map((cu, i) => {
        const angle = i === 0 || i === 3 || i === 6 || i === 9;
        const p1 = polar(c, c, R.core, cu, asc);
        const p2 = polar(c, c, angle ? R.zIn : R.hIn, cu, asc);
        const next = cusps[(i + 1) % 12];
        const midLon = cu + (((next - cu + 360) % 360) / 2);
        const n = polar(c, c, (R.core + R.hIn) / 2 - 8, midLon, asc);
        return (
          <g key={i}>
            <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={angle ? GOLD : "rgba(226,182,92,.45)"} strokeWidth={angle ? 1.1 : 0.6} />
            <text x={n.x} y={n.y} fill="#9fb0bf" fontSize={9} textAnchor="middle" dominantBaseline="central">{i + 1}</text>
          </g>
        );
      })}

      {/* aspect lines between today's planets and natal points */}
      {lines.map((l) => {
        const a = polar(c, c, R.core, l.from, asc);
        const b = polar(c, c, R.core, l.to, asc);
        return <line key={l.key} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={l.col} strokeWidth={1.2} opacity={0.85} />;
      })}

      {/* natal planets (inner) */}
      {natal.map((p) => {
        const g = polar(c, c, (R.hIn + R.core) / 2 + 9, p.at, asc);
        const tick = polar(c, c, R.hIn, p.lon, asc);
        const tick2 = polar(c, c, R.hIn - 5, p.lon, asc);
        return (
          <g key={`n-${p.key}`}>
            <line x1={tick.x} y1={tick.y} x2={tick2.x} y2={tick2.y} stroke={CREAM} strokeWidth={1} />
            <text x={g.x} y={g.y} fill={CREAM} fontSize={13} textAnchor="middle" dominantBaseline="central">{glyph(p.glyph)}</text>
          </g>
        );
      })}

      {/* today's planets (outer, teal) */}
      {sky.map((p) => {
        const g = polar(c, c, (R.zIn + R.tIn) / 2, p.at, asc);
        const tick = polar(c, c, R.zIn, p.lon, asc);
        const tick2 = polar(c, c, R.zIn - 5, p.lon, asc);
        return (
          <g key={`t-${p.key}`}>
            <line x1={tick.x} y1={tick.y} x2={tick2.x} y2={tick2.y} stroke={TEAL} strokeWidth={1} />
            <text x={g.x} y={g.y} fill={TEAL} fontSize={13} textAnchor="middle" dominantBaseline="central">{glyph(p.g)}</text>
          </g>
        );
      })}

      {/* AC / MC markers */}
      {(() => {
        const ac = polar(c, c, R.zOut + 0, asc, asc);
        return <text x={ac.x - 4} y={ac.y - 8} fill={GOLD} fontSize={9} textAnchor="end">AC</text>;
      })()}
      {(() => {
        const mc = polar(c, c, R.zOut - 4, reading.natal.midheaven.lon, asc);
        return <text x={mc.x + 6} y={mc.y - 4} fill={GOLD} fontSize={9}>MC</text>;
      })()}
    </svg>
  );
}

/** North Indian chart: houses fixed, counterclockwise from the top diamond. */
const NI_CENTERS: [number, number][] = [
  [0.5, 0.25], [0.25, 0.1], [0.1, 0.25], [0.25, 0.5], [0.1, 0.75], [0.25, 0.9],
  [0.5, 0.75], [0.75, 0.9], [0.9, 0.75], [0.75, 0.5], [0.9, 0.25], [0.75, 0.1],
];

export function NorthIndianChart({ reading }: { reading: TodayReading }) {
  const W = 320;
  const byHouse = new Map<number, { natal: Planet[]; sky: TransitRow[] }>();
  for (let h = 1; h <= 12; h++) byHouse.set(h, { natal: [], sky: [] });
  reading.natal.planets.forEach((p) => byHouse.get(p.house)!.natal.push(p));
  reading.transits.forEach((t) => byHouse.get(t.house_number)!.sky.push(t));

  return (
    <svg viewBox={`0 0 ${W} ${W}`} width="100%" style={{ maxWidth: 360, alignSelf: "center" }} role="img"
      aria-label={`Your Vedic chart, ${reading.natal.lagna} Lagna, with today's planets in teal.`}>
      <rect x={1} y={1} width={W - 2} height={W - 2} fill="rgba(6,11,22,.55)" stroke={GOLD} strokeWidth={1.2} rx={4} />
      <g stroke={GOLD} strokeWidth={0.8} fill="none">
        <line x1={0} y1={0} x2={W} y2={W} />
        <line x1={W} y1={0} x2={0} y2={W} />
        <polygon points={`${W / 2},1 ${W - 1},${W / 2} ${W / 2},${W - 1} 1,${W / 2}`} />
      </g>
      {NI_CENTERS.map(([fx, fy], i) => {
        const h = i + 1;
        const cell = byHouse.get(h)!;
        const cx = fx * W;
        const cy = fy * W;
        const small = [2, 3, 5, 6, 8, 9, 11, 12].includes(h);
        const rows = [
          ...cell.natal.map((p) => ({ g: p.glyph, col: CREAM, k: `n${p.key}` })),
          ...cell.sky.map((t) => ({ g: t.g, col: TEAL, k: `t${t.key}` })),
        ];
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
