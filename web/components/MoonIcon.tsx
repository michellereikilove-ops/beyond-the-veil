/** The Moon drawn at its real phase (lit fraction, waxing or waning). */
export function MoonIcon({ fraction, waxing, size = 56, breathe = false }: { fraction: number; waxing: boolean; size?: number; breathe?: boolean }) {
  const r = 26;
  const k = 1 - 2 * fraction; // terminator ellipse x-radius factor
  const rx = Math.abs(k) * r;
  const lit = waxing ? 1 : 0;
  // Lit limb half-circle + terminator half-ellipse.
  const sweepLimb = lit;
  const sweepTerm = fraction > 0.5 ? lit : 1 - lit;
  const d = `M30 4 A${r} ${r} 0 0 ${sweepLimb} 30 56 A${rx} ${r} 0 0 ${sweepTerm} 30 4z`;
  return (
    <svg aria-hidden="true" className={breathe ? "moon-breathe" : undefined} width={size} height={size} viewBox="0 0 60 60" style={{ flex: "none", filter: "drop-shadow(0 0 10px rgba(243,227,184,.45))" }}>
      <circle cx="30" cy="30" r={r} fill="#16263a" stroke="rgba(243,227,184,.35)" />
      <path d={d} fill="#f3e3b8" />
    </svg>
  );
}

