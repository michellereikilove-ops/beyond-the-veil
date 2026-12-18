"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { EngineError, Loading, Shell, TraditionToggle } from "@/components/Shell";
import { NorthIndianChart, WesternWheel, type WheelLine } from "@/components/SkyWheel";
import { MoonCard } from "@/components/MoonCard";
import { Story } from "@/components/Story";
import { glyph, SIGN_GLYPH } from "@/lib/glyph";
import { api, fmtMonth } from "@/lib/api";
import type { TodayReading, Tradition } from "@/lib/types";
import { useTradition } from "@/lib/useTradition";

export default function TodayPage() {
  const router = useRouter();
  const [tradition, setTradition] = useTradition();

  useEffect(() => {
    // First visit on this device: show the welcome and birth-data setup once.
    if (!localStorage.getItem("bv-welcomed")) router.replace("/welcome");
  }, [router]);
  const [reading, setReading] = useState<TodayReading | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [openAspects, setOpenAspects] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    const date = new URLSearchParams(window.location.search).get("date");
    const q = new URLSearchParams({ tradition });
    if (date) q.set("date", date);
    api<TodayReading>(`/today?${q}`)
      .then((d) => !cancelled && setReading(d))
      .catch((e) => {
        if (cancelled) return;
        // Signed in but no birth data yet (a new member): go to setup.
        if (String(e.message).startsWith("No profile named")) router.replace("/welcome");
        else setError(e.message);
      });
    return () => { cancelled = true; };
  }, [tradition, router]);

  const r = reading && reading.tradition === tradition ? reading : null;

  return (
    <Shell kicker={"\u00a0"} title="Today">
      {error ? <EngineError error={error} /> : !r ? <Loading /> : <Reading r={r} open={open} setOpen={setOpen} openAspects={openAspects} setOpenAspects={setOpenAspects} tradition={tradition} setTradition={setTradition} />}
    </Shell>
  );
}

function Reading({ r, open, setOpen, openAspects, setOpenAspects, tradition, setTradition }: {
  r: TodayReading; open: boolean; setOpen: (v: boolean) => void; openAspects: boolean; setOpenAspects: (v: boolean) => void;
  tradition: Tradition; setTradition: (t: Tradition) => void;
}) {
  const vedic = r.tradition === "vedic";
  return (
    <main className="main">

      {/* Top of Today: Moon on the left, the story player beside it on the right (Kat, 2026-12-18).
          On a phone the two stack, Moon first. */}
      <div className="today-top">
        <MoonCard r={r} />
        <Story text={r.story} title="" listenText="" intro={r.todays} collapsible heading="Your Story"
          lead={<p style={{ margin: 0, font: "italic 400 18px/1.45 var(--display)", color: "var(--soft)", textAlign: "center" }}>{r.todays.split(/(?<=\.)\s/)[0]}</p>} />
      </div>

      {/* Sky over your chart */}
      <section className="card" aria-label="Today’s sky over your chart">
        {/* Western / Vedic lives with the chart it changes (Kat, 2026-12-18). */}
        <div style={{ display: "flex", justifyContent: "center" }}><TraditionToggle tradition={tradition} onTradition={setTradition} /></div>
        {vedic ? (
          <NorthIndianChart
            natal={r.natal.planets.map((p) => ({ key: p.key, g: p.glyph, house: p.house }))}
            overlay={r.transits.map((t) => ({ key: t.key, g: t.g, house: t.house_number }))}
            label={`Your Vedic chart, ${r.natal.lagna} Lagna, with today's planets in teal.`} />
        ) : (
          <WesternWheel
            natal={{ asc: r.natal.ascendant.lon, mc: r.natal.midheaven.lon, cusps: r.natal.cusps, planets: r.natal.planets.map((p) => ({ key: p.key, g: p.glyph, lon: p.lon })) }}
            outer={r.transits.map((t) => ({ key: t.key, g: t.g, lon: t.lon }))}
            lines={aspectLines(r)}
            label={`Your natal chart with today's planets around it. Ascendant ${r.natal.ascendant.dms}.`} />
        )}
        <ChartKey vedic={vedic} />
        {vedic && r.natal.dasha && (
          <p style={{ margin: 0, font: "400 13px/1.5 var(--body)", color: "var(--soft)" }}>
            {r.natal.lagna} Lagna · Moon in {r.natal.moon_sign} ({r.natal.moon_nakshatra?.name}) · {r.natal.dasha.mahadasha} Mahadasha
            to {fmtMonth(r.natal.dasha.mahadasha_end)}, {r.natal.dasha.antardasha} Antardasha to {fmtMonth(r.natal.dasha.antardasha_end)}
          </p>
        )}
      </section>

      {/* Transits */}
      <Fold id="tr-h" title="Transits" open={open} setOpen={setOpen}>
            <HouseGrid transits={r.transits} />
      </Fold>

      {/* Aspects */}
      <Fold id="ka-h" title="Aspects" open={openAspects} setOpen={setOpenAspects}>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <p className="label">How long each one lasts</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 14, font: "400 12px var(--body)", color: "var(--muted)" }}>
                <span><span style={{ color: "#6cc4c0" }}>●</span> Flow</span><span><span style={{ color: "#e2b65c" }}>●</span> Fusion</span><span><span style={{ color: "#e08a5c" }}>●</span> Tension</span>
              </div>
              {r.aspects.map((a) => (
                <article key={a.title} className="card" style={{ padding: "14px 16px", gap: 8 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
                    <h3 style={{ margin: 0, font: "600 14px/1.35 var(--body)", color: "var(--cream)" }}>{a.title}</h3>
                    <span aria-hidden="true" style={{ flex: "none", font: "16px serif", color: a.col }}>{glyph(a.glyph)}</span>
                  </div>
                  <p style={{ margin: 0, font: "400 13px/1.5 var(--body)", color: "#c3ccd5" }}>{a.note}</p>
                  <span style={{ font: "600 11px var(--body)", letterSpacing: ".08em", textTransform: "uppercase", color: a.col }}>{a.span}</span>
                  <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "4px 12px", font: "400 12px var(--body)", color: "var(--muted)" }}>
                    <span>{a.dates}</span><span>{a.peak} · {a.orb}</span>
                  </div>
                </article>
              ))}
            </div>
      </Fold>

      <p className="muted" style={{ margin: 0, font: "400 11px/1.5 var(--body)", textAlign: "center" }}>
        Calculated with Swiss Ephemeris · {r.natal.zodiac}, {r.natal.house_system} houses · times in {r.display_tz.replace("_", " ")}
        {r.writer === "template" && " · reading written by the built-in template (add a Claude key for Claude-written readings)"}
      </p>
    </main>
  );
}

/** Lines from today's planets to the natal points they aspect. */
function aspectLines(r: TodayReading): WheelLine[] {
  const natal = new Map<string, number>(r.natal.planets.map((p) => [p.name, p.lon]));
  natal.set("Ascendant", r.natal.ascendant.lon);
  natal.set("Midheaven", r.natal.midheaven.lon);
  const sky = new Map<string, number>(r.transits.map((t) => [t.name, t.lon]));
  const out: WheelLine[] = [];
  for (const a of r.aspects) {
    const m = a.title.match(/^(\w+) \w+ your natal (\w+)$/);
    const from = m && sky.get(m[1]);
    const to = m && natal.get(m[2]);
    if (from != null && to != null) out.push({ key: a.title, from, to, col: a.col });
  }
  return out;
}





/** Planets grouped by the house they stand in, houses in order: easy to skim. */
function HouseGrid({ transits }: { transits: TodayReading["transits"] }) {
  const houses = new Map<number, TodayReading["transits"]>();
  for (const t of transits) houses.set(t.house_number, [...(houses.get(t.house_number) ?? []), t]);
  const rows = [...houses.entries()].sort((a, b) => a[0] - b[0]);
  return (
    <div role="table" aria-label="Today's planets by house" style={{ display: "flex", flexDirection: "column" }}>
      {rows.map(([n, ps]) => (
        <div role="row" key={n} style={{ display: "grid", gridTemplateColumns: "84px minmax(0, 1fr)", alignItems: "center", gap: 12,
          padding: "12px 0", borderBottom: "1px solid rgba(226,182,92,.14)" }}>
          <span role="rowheader"><HouseBadge label={ps[0].house} /></span>
          <div role="cell" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {ps.map((t) => {
              const sign = t.pos.replace("℞", "").trim().split(" ").pop() ?? "";
              const deg = t.pos.split(" ")[0];
              return (
                <div key={t.key} style={{ display: "grid", gridTemplateColumns: "24px minmax(0, 1fr) auto", alignItems: "center", gap: 8 }}>
                  <span aria-hidden="true" style={{ font: "19px/1 serif", color: "var(--gold-light)", textAlign: "center" }}>{glyph(t.g)}</span>
                  <span style={{ font: "600 15px var(--body)", color: "var(--cream)", display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    {t.name}
                    {t.retrograde && <span title="Retrograde" style={{ font: "600 10px var(--body)", letterSpacing: ".08em", color: "#e08a5c",
                      border: "1px solid rgba(224,138,92,.6)", borderRadius: 999, padding: "1px 7px" }}>℞ RETRO</span>}
                  </span>
                  <span style={{ font: "400 13px var(--body)", color: "var(--soft)", whiteSpace: "nowrap" }}>
                    <span aria-hidden="true" style={{ color: "#8fd6d2", marginRight: 5 }}>{glyph(SIGN_GLYPH[sign] ?? "")}</span>
                    {sign} <span style={{ color: "var(--muted)" }}>{deg}</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Key under the chart: which ring is which, then what each aspect color means
 * (same names and colors as the Key aspects list: Fusion, Tension, Flow). */
function ChartKey({ vedic }: { vedic: boolean }) {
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
  return (
    <div style={{ display: "grid", gridTemplateColumns: vedic ? "1fr" : "repeat(auto-fit, minmax(150px, 1fr))", gap: "10px 18px",
      paddingTop: 12, borderTop: "1px solid rgba(226,182,92,.18)" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <p className="label" style={{ fontSize: 10 }}>Planets</p>
        {row(dot("#f3e3b8"), "Your natal planets", vedic ? "· cream" : "· inner ring")}
        {row(dot("#8fd6d2"), "Today’s planets", vedic ? "· teal" : "· outer ring")}
      </div>
      {!vedic && (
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

/** House as a small gold ring with the number (like the chart wheel), name beneath. */
function HouseBadge({ label }: { label: string }) {
  const [num, ...rest] = label.split(" ");
  const name = rest.join(" ").split(" · ");
  return (
    <span aria-label={`House ${label}`} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, width: 84 }}>
      <span aria-hidden="true" style={{ width: 34, height: 34, borderRadius: "50%", border: "1px solid #e2b65c", display: "flex", alignItems: "center", justifyContent: "center",
        font: "600 18px/1 var(--display)", color: "var(--gold-light)", background: "radial-gradient(circle, rgba(226,182,92,.18), rgba(6,11,22,.6) 70%)",
        boxShadow: "0 0 10px rgba(226,182,92,.3)", fontVariantNumeric: "lining-nums" }}>{num}</span>
      <span aria-hidden="true" style={{ font: "600 9px/1.25 var(--body)", letterSpacing: ".14em", textTransform: "uppercase", color: "#c9b58a", textAlign: "center" }}>
        {name.map((n, i) => <span key={i} style={{ display: "block", opacity: i === 0 && name.length > 1 ? 0.75 : 1 }}>{n}</span>)}
      </span>
    </span>
  );
}

function Fold({ id, title, open, setOpen, children }: {
  id: string; title: string; open: boolean; setOpen: (v: boolean) => void; children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="card"
        style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 52, padding: "0 18px", color: "var(--cream)", cursor: "pointer", textAlign: "left" }}>
        {/* Gold all-caps title, same style as the chart key's PLANETS / ASPECT LINES (Kat, 2026-12-18). */}
        <span id={id} className="label" style={{ fontSize: 13 }}>{title}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--gold)" strokeWidth="2" aria-hidden="true"
          style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform .2s" }}><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {open && children}
    </section>
  );
}
