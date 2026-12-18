import { Constellation, MoonIcon } from "@/components/MoonIcon";
import { glyph, SIGN_GLYPH } from "@/lib/glyph";
import { PHASE_MEANING } from "@/lib/moonPhase";
import type { TodayReading } from "@/lib/types";

/** Moon today: phase as light and shadow, what it empowers, sign, house and timing. */
export function MoonCard({ r }: { r: TodayReading }) {
  const m = r.moon;
  const meaning = PHASE_MEANING[m.phase];
  const light = Math.round(m.illumination * 100);
  const house = r.transits.find((t) => t.key === "moon");
  // detail[0] is "66% lit · waxing · entered Aries Dec 17 8:34 AM"; keep only the timing parts.
  const timing = [m.detail[0]?.split(" · ").slice(2).join(" · "), ...m.detail.slice(1)]
    .filter((d) => d && !d.startsWith("Nakshatra"));
  return (
    <section className="card" aria-labelledby="mo-h" style={{ gap: 14, padding: "18px 18px 16px", position: "relative", overflow: "hidden" }}>
      {/* The Moon's sign written in the stars, drawing itself in behind the header. */}
      <span title={`${m.sign} constellation`} style={{ position: "absolute", top: 8, right: 10, opacity: 0.6, pointerEvents: "none" }}>
        <Constellation sign={m.sign} width={120} />
      </span>
      <div style={{ display: "flex", alignItems: "center", gap: 16, position: "relative" }}>
        <MoonIcon fraction={m.illumination} waxing={m.waxing} size={64} magic />
        <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
          <h2 id="mo-h" aria-label={`Moon today: ${m.phase}`} style={{ margin: 0, font: "600 22px/1.15 var(--display)", color: "var(--cream)" }}>{m.phase}</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            <Chip label="Sign"><span aria-hidden="true" style={{ color: "#8fd6d2", marginRight: 5 }}>{glyph(SIGN_GLYPH[m.sign] ?? "")}</span>{m.sign}</Chip>
            {house && <Chip label="House"><b style={{ color: "var(--gold-light)", marginRight: 5 }}>{house.house_number}</b>{house.house.split(" ").slice(1).join(" ")}</Chip>}
            {m.nakshatra && <Chip label="Nakshatra">{m.nakshatra.name}</Chip>}
          </div>
        </div>
      </div>

      {/* Light and shadow (numbers only; Kat removed the bar) */}
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", font: "600 11px var(--body)", letterSpacing: ".1em", textTransform: "uppercase" }}>
          <span style={{ color: "#f3e3b8" }}>Light {light}%</span>
          <span style={{ color: "var(--muted)" }}>{m.waxing ? "Light growing ↑" : "Shadow growing ↓"}</span>
          <span style={{ color: "#8fa3c4" }}>Shadow {100 - light}%</span>
        </div>
      </div>

      {meaning && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <Row label="Light" color="#f3e3b8" text={meaning.light} />
          <Row label="Shadow" color="#8fa3c4" text={meaning.shadow} />
          <p style={{ margin: 0, padding: "10px 12px", borderRadius: 12, background: "rgba(226,182,92,.1)", border: "1px solid rgba(226,182,92,.3)",
            font: "500 15px/1.5 var(--body)", color: "var(--cream)" }}>
            <span style={{ display: "block", font: "600 10px var(--body)", letterSpacing: ".14em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 3 }}>Your power today</span>
            {meaning.power}
          </p>
        </div>
      )}

      {timing.length > 0 && (
        <p style={{ margin: 0, font: "400 12px/1.5 var(--body)", color: "var(--muted)" }}>
          {timing.map((d, i) => <span key={i} style={{ display: "block" }}>{d[0].toUpperCase() + d.slice(1)}</span>)}
        </p>
      )}
    </section>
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

function Row({ label, color, text }: { label: string; color: string; text: string }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "64px minmax(0, 1fr)", gap: 10, alignItems: "baseline" }}>
      <span style={{ font: "600 10px var(--body)", letterSpacing: ".14em", textTransform: "uppercase", color }}>{label}</span>
      <span style={{ font: "400 14px/1.5 var(--body)", color: "var(--soft)" }}>{text}</span>
    </div>
  );
}
