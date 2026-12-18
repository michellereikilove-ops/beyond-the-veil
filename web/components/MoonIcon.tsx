/** The Moon drawn at its real phase (lit fraction, waxing or waning).
 * With `magic`, a faint orbit turns slowly around it carrying a small star,
 * and a few four-point sparkles twinkle nearby (Today's Moon card). */
export function MoonIcon({ fraction, waxing, size = 56, magic = false }: { fraction: number; waxing: boolean; size?: number; magic?: boolean }) {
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
  // Same Moon, drawn inside a larger canvas so the orbit and sparkles have room.
  const star = (x: number, y: number, s: number) =>
    `M${x} ${y - s}L${x + s * 0.22} ${y - s * 0.22}L${x + s} ${y}L${x + s * 0.22} ${y + s * 0.22}L${x} ${y + s}L${x - s * 0.22} ${y + s * 0.22}L${x - s} ${y}L${x - s * 0.22} ${y - s * 0.22}z`;
  return (
    <svg aria-hidden="true" width={size * 1.5} height={size * 1.5} viewBox="-15 -15 90 90" style={{ flex: "none", margin: -size * 0.25, overflow: "visible" }}>
      <g style={{ filter: "drop-shadow(0 0 10px rgba(243,227,184,.45))" }}>{moon}</g>
      <g className="moon-orbit">
        <circle cx="30" cy="30" r="38" fill="none" stroke="rgba(226,182,92,.35)" strokeWidth=".6" strokeDasharray="1 3.5" />
        <path d={star(30, -8, 3.2)} fill="#f3d48f" style={{ filter: "drop-shadow(0 0 3px #f3d48f)" }} />
      </g>
      <path className="sparkle" d={star(62, 6, 2.6)} fill="#f3e3b8" style={{ animationDelay: "0s" }} />
      <path className="sparkle" d={star(-4, 52, 2)} fill="#8fd6d2" style={{ animationDelay: "1.6s" }} />
      <path className="sparkle" d={star(66, 58, 1.6)} fill="#f3d48f" style={{ animationDelay: "3.1s" }} />
      <path className="sparkle" d={star(-6, 2, 1.4)} fill="#f3e3b8" style={{ animationDelay: "4.4s" }} />
    </svg>
  );
}
