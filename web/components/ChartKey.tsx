/** Key under a chart: which ring is which, then what each aspect line color means
 * (same names and colors as the aspect lists: Fusion, Tension, Flow). */
export function ChartKey({ vedic, outer, lines = true }: {
  vedic: boolean;
  /** The second set of planets on the chart (today's sky, or another person's), if any. */
  outer?: { label: string; color: string; colorName: string };
  lines?: boolean;
}) {
  const dot = (col: string) => (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7.5" fill="rgba(7,13,26,.9)" stroke={col} strokeOpacity=".6" /><circle cx="9" cy="9" r="3" fill={col} /></svg>
  );
  const line = (col: string) => (
    <svg width="26" height="18" viewBox="0 0 26 18" aria-hidden="true"><line x1="3" y1="9" x2="23" y2="9" stroke={col} strokeWidth="2.4" strokeLinecap="round" /><circle cx="3" cy="9" r="2" fill={col} /><circle cx="23" cy="9" r="2" fill={col} /></svg>
  );
  const row = (icon: React.ReactNode, title: string, sub: string) => (
    <div style={{ display: "grid", gridTemplateColumns: "28px minmax(0, 1fr)", alignItems: "center", gap: 8 }}>
      <span style={{ display: "flex", justifyContent: "center" }}>{icon}</span>
      <span style={{ font: "600 13px/1.3 var(--body)", color: "var(--cream)" }}>{title} <span style={{ fontWeight: 400, color: "var(--muted)" }}>{sub}</span></span>
    </div>
  );
  const showLines = !vedic && lines;
  return (
    <div style={{ display: "grid", gridTemplateColumns: showLines ? "repeat(auto-fit, minmax(150px, 1fr))" : "1fr", gap: "10px 18px",
      paddingTop: 12, borderTop: "1px solid rgba(226,182,92,.18)" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <p className="label" style={{ fontSize: 10 }}>Planets</p>
        {row(dot("#f3e3b8"), "Your natal planets", vedic ? "· cream" : outer ? "· inner ring" : "")}
        {outer && row(dot(outer.color), outer.label, vedic ? `· ${outer.colorName}` : "· outer ring")}
      </div>
      {showLines && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <p className="label" style={{ fontSize: 10 }}>Aspect lines</p>
          {row(line("#e2b65c"), "Fusion", "· conjunction")}
          {row(line("#e08a5c"), "Tension", "· square, opposition")}
          {row(line("#6cc4c0"), "Flow", "· sextile, trine")}
        </div>
      )}
    </div>
  );
}
