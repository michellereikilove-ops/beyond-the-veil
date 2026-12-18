"use client";

import { useEffect, useState } from "react";
import { Logo, Nav } from "@/components/Nav";
import { Reflection } from "@/components/Reflection";
import { NorthIndianChart, WesternBiWheel } from "@/components/SkyWheel";
import { Story } from "@/components/Story";
import { glyph } from "@/lib/glyph";
import type { TodayReading, Tradition } from "@/lib/types";

const TRAD_KEY = "bv-tradition";

export default function TodayPage() {
  const [tradition, setTradition] = useState<Tradition>("western");
  const [reading, setReading] = useState<TodayReading | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem(TRAD_KEY);
    if (saved === "vedic" || saved === "western") setTradition(saved);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    const date = new URLSearchParams(window.location.search).get("date");
    const q = new URLSearchParams({ tradition });
    if (date) q.set("date", date);
    fetch(`/api/today?${q}`)
      .then(async (r) => {
        if (!r.ok) throw new Error(`The chart engine answered ${r.status}`);
        return r.json();
      })
      .then((d: TodayReading) => !cancelled && setReading(d))
      .catch((e) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, [tradition]);

  function choose(t: Tradition) {
    setTradition(t);
    localStorage.setItem(TRAD_KEY, t);
  }

  const vedic = tradition === "vedic";
  const r = reading && reading.tradition === tradition ? reading : null;

  return (
    <div className="shell">
      <Nav variant="rail" />
      <div className="page sky">
        <svg aria-hidden="true" width="150" height="110" viewBox="0 0 150 110" style={{ position: "absolute", top: 64, right: 8, zIndex: -1, opacity: 0.45 }}>
          <polyline points="8,92 34,70 58,78 82,46 110,40 138,12" fill="none" stroke="#e2b65c" strokeWidth=".7" strokeDasharray="2,3" />
          <polyline points="82,46 92,84" fill="none" stroke="#e2b65c" strokeWidth=".7" strokeDasharray="2,3" />
          <g fill="#f3d48f"><circle cx="8" cy="92" r="1.6" /><circle cx="34" cy="70" r="2" /><circle cx="58" cy="78" r="1.4" /><circle cx="82" cy="46" r="2.4" /><circle cx="110" cy="40" r="1.6" /><circle cx="138" cy="12" r="2.2" /><circle cx="92" cy="84" r="1.5" /></g>
        </svg>
        {r && <span className="shoot" aria-hidden="true" key={`${r.date}-${r.tradition}`} />}
        <div className="column">
          <header style={{ display: "flex", flexDirection: "column", gap: 16, padding: "20px 22px 6px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span className="mobile-logo"><Logo /></span>
            </div>
            <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 10 }}>
              <div>
                <p style={{ margin: 0, font: "500 13px var(--body)", color: "var(--muted)" }}>{r?.weekday ?? "\u00a0"}</p>
                <h1 style={{ margin: 0, font: "600 26px/1.1 var(--display)", color: "var(--cream)" }}>{r?.date_label ?? "Today"}</h1>
              </div>
              <div role="group" aria-label="Tradition" className="toggle">
                <button type="button" aria-pressed={!vedic} onClick={() => choose("western")}>Western</button>
                <button type="button" aria-pressed={vedic} onClick={() => choose("vedic")}>Vedic</button>
              </div>
            </div>
          </header>

          {error && (
            <main className="main"><div className="card" role="alert">
              <p className="label">Can’t reach the chart engine</p>
              <p style={{ margin: 0 }}>{error}. Start it with <code>uvicorn bv_engine.api:app</code> in the engine folder.</p>
            </div></main>
          )}
          {!error && !r && (
            <main className="main" aria-busy="true">
              <p className="muted" style={{ textAlign: "center", padding: "120px 0" }}>Reading the sky…</p>
            </main>
          )}
          {r && <Reading r={r} open={open} setOpen={setOpen} />}
        </div>
        <Nav variant="bar" />
      </div>
    </div>
  );
}

function Reading({ r, open, setOpen }: { r: TodayReading; open: boolean; setOpen: (v: boolean) => void }) {
  const vedic = r.tradition === "vedic";
  const tags = r.aspects.filter((a) => a.type !== "sky").slice(0, 2).map((a) => glyph(a.glyph));
  return (
    <main className="main">
      {/* Word */}
      <section aria-labelledby="w-h" style={{ position: "relative", isolation: "isolate", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 10, padding: "70px 0 64px" }}>
        <svg aria-hidden="true" viewBox="0 0 300 300" style={{ position: "absolute", left: "50%", top: "50%", width: 280, height: 280, transform: "translate(-50%, -50%)", zIndex: -1, opacity: 0.5 }}>
          <g fill="none" stroke="#e2b65c">
            <circle cx="150" cy="150" r="140" strokeWidth=".6" /><circle cx="150" cy="150" r="118" strokeWidth=".5" strokeDasharray="1,4" />
            <circle cx="150" cy="150" r="92" strokeWidth=".6" /><polygon points="150,10 271,220 29,220" strokeWidth=".5" />
            <polygon points="150,290 29,80 271,80" strokeWidth=".5" /><circle cx="150" cy="150" r="46" strokeWidth=".5" />
          </g>
        </svg>
        <p id="w-h" className="label">Your word</p>
        <p className="reveal" key={r.word} style={{ margin: 0, font: "600 64px/1 var(--display)", letterSpacing: ".06em", color: "var(--gold-light)", textShadow: "0 0 24px rgba(226,182,92,.45)", overflowWrap: "anywhere" }}>{r.word}</p>
        <svg width="140" height="12" viewBox="0 0 140 12" aria-hidden="true"><path d="M0 6h60M80 6h60" stroke="#e2b65c" strokeWidth="1" /><path d="M70 1l5 5-5 5-5-5z" fill="none" stroke="#e2b65c" /></svg>
      </section>

      {/* Quote */}
      <figure className="card" style={{ margin: 0, textAlign: "center", gap: 10 }}>
        <blockquote style={{ margin: 0, font: "italic 500 24px/1.3 var(--display)", color: "var(--cream)" }}>“{r.quote.text}”</blockquote>
        <figcaption style={{ font: "500 12px var(--body)", letterSpacing: ".06em", color: "#c9b58a" }}>
          {r.quote.author.toUpperCase()} · <cite style={{ fontStyle: "italic" }}>{r.quote.source}</cite>
        </figcaption>
      </figure>

      {/* Moon */}
      <section className="card" aria-labelledby="mo-h" style={{ flexDirection: "row", alignItems: "center", gap: 16, padding: "16px 18px" }}>
        <MoonIcon fraction={r.moon.illumination} waxing={r.moon.waxing} />
        <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 3 }}>
          <p id="mo-h" className="label">Moon today</p>
          <p style={{ margin: 0, font: "600 18px/1.2 var(--display)", color: "var(--cream)" }}>{r.moon.title}</p>
          <p style={{ margin: 0, font: "400 12px/1.45 var(--body)", color: "var(--soft)" }}>
            {r.moon.detail.map((d, i) => <span key={i}>{d}{i < r.moon.detail.length - 1 && <br />}</span>)}
          </p>
        </div>
      </section>

      {/* Today's energy */}
      <section aria-labelledby="t-h" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <p id="t-h" className="label">Today’s energy</p>
        <p style={{ margin: 0, font: "400 15px/1.65 var(--body)" }}>{r.todays}</p>
        <p style={{ margin: 0, font: "italic 500 18px/1.4 var(--display)", color: "#c9b58a" }}>{r.contemplation}</p>
      </section>

      <Reflection date={`${r.date}`} word={r.word} tags={tags} prompt={r.contemplation} />

      {/* Sky over your chart */}
      <section className="card" aria-labelledby="sky-h">
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10 }}>
          <p id="sky-h" className="label">Today’s sky over your chart</p>
          <span className="muted" style={{ font: "500 12px var(--body)" }}>{vedic ? "Transits in teal" : "Inner natal · outer today"}</span>
        </div>
        {vedic ? <NorthIndianChart reading={r} /> : <WesternBiWheel reading={r} />}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 16px", font: "400 12px var(--body)", color: "var(--soft)" }}>
          <span><span aria-hidden="true" style={{ color: "#f3e3b8" }}>●</span> Your natal planets</span>
          <span><span aria-hidden="true" style={{ color: "#8fd6d2" }}>●</span> Today’s planets</span>
          {!vedic && <>
            <span><span aria-hidden="true" style={{ color: "#e2b65c" }}>━</span> Conjunction</span>
            <span><span aria-hidden="true" style={{ color: "#e08a5c" }}>━</span> Square, opposition</span>
            <span><span aria-hidden="true" style={{ color: "#6cc4c0" }}>━</span> Sextile, trine</span>
          </>}
        </div>
        {vedic && r.natal.dasha && (
          <p style={{ margin: 0, font: "400 13px/1.5 var(--body)", color: "var(--soft)" }}>
            {r.natal.lagna} Lagna · Moon in {r.natal.moon_sign} ({r.natal.moon_nakshatra?.name}) · {r.natal.dasha.mahadasha} Mahadasha
            to {fmtMonth(r.natal.dasha.mahadasha_end)}, {r.natal.dasha.antardasha} Antardasha to {fmtMonth(r.natal.dasha.antardasha_end)}
          </p>
        )}
      </section>

      <Story text={r.story} />

      {/* Practice */}
      <section className="card" aria-labelledby="ri-h">
        <p id="ri-h" className="label">Today’s practice</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
          <Tile label="Crystal" title={r.practice.crystal} why={r.practice.crystal_why} />
          <Tile label="Color" title={r.practice.color} why={r.practice.color_why} swatch={r.practice.color_hex} />
        </div>
        <Small label={r.practice.breath_title} text={r.practice.breath} />
        <Small label="Small act" text={r.practice.small_act} />
      </section>

      {/* Transits in detail */}
      <section aria-labelledby="tr-h" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="card"
          style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 52, padding: "0 18px", color: "var(--cream)", cursor: "pointer", textAlign: "left" }}>
          <span id="tr-h" style={{ font: "600 15px var(--body)" }}>Transits in detail</span>
          <span style={{ font: "500 13px var(--body)", color: "var(--gold)" }}>{open ? "Hide" : "Show"}</span>
        </button>
        {open && (
          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <p className="label" style={{ marginBottom: 8 }}>Planets through your houses · {vedic ? "Vedic, whole sign" : "Western, Placidus"}</p>
              {r.transits.map((t) => (
                <div key={t.key} style={{ display: "grid", gridTemplateColumns: "34px minmax(0, 1fr) auto", alignItems: "center", gap: 10, padding: "10px 0", borderBottom: "1px solid rgba(226,182,92,.14)" }}>
                  <span aria-hidden="true" style={{ font: "20px/1 serif", color: "var(--gold-light)", textAlign: "center" }}>{glyph(t.g)}</span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ font: "600 14px var(--body)", color: "var(--cream)" }}>{t.name} <span style={{ fontWeight: 400, color: "var(--muted)" }}>in {t.pos}</span></div>
                    <div style={{ font: "400 12px/1.4 var(--body)", color: "var(--muted)" }}>{t.meaning}</div>
                  </div>
                  <span style={{ font: "600 12px var(--body)", color: "#0a1424", background: "#c9b58a", borderRadius: 999, padding: "4px 9px", whiteSpace: "nowrap" }}>{t.house}</span>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <p className="label">Key aspects and how long they last</p>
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
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ flex: "none", width: 62, font: "600 11px var(--body)", letterSpacing: ".08em", textTransform: "uppercase", color: a.col }}>{a.span}</span>
                    <div style={{ flex: 1, height: 6, borderRadius: 3, background: "rgba(159,176,191,.2)" }}>
                      <div style={{ height: 6, borderRadius: 3, width: a.wpct, background: a.col }} />
                    </div>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "4px 12px", font: "400 12px var(--body)", color: "var(--muted)" }}>
                    <span>{a.dates}</span><span>{a.peak} · {a.orb}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </section>

      <p className="muted" style={{ margin: 0, font: "400 11px/1.5 var(--body)", textAlign: "center" }}>
        Calculated with Swiss Ephemeris · {r.natal.zodiac}, {r.natal.house_system} houses · times in {r.display_tz.replace("_", " ")}
        {r.writer === "template" && " · reading written by the built-in template (add a Claude key for Claude-written readings)"}
      </p>
    </main>
  );
}

function fmtMonth(iso: string) {
  return new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

function Tile({ label, title, why, swatch }: { label: string; title: string; why: string; swatch?: string }) {
  return (
    <div style={{ padding: 12, borderRadius: 14, background: "rgba(6,11,22,.55)", border: "1px solid rgba(226,182,92,.2)" }}>
      <div style={{ font: "600 10px var(--body)", letterSpacing: ".12em", textTransform: "uppercase", color: "var(--muted)" }}>{label}</div>
      <div style={{ marginTop: 4, display: "flex", alignItems: "center", gap: 8, font: "600 15px var(--body)", color: "var(--cream)" }}>
        {swatch && <span aria-hidden="true" style={{ width: 14, height: 14, borderRadius: "50%", background: swatch, boxShadow: `0 0 8px ${swatch}` }} />}
        {title}
      </div>
      <div style={{ font: "400 12px/1.4 var(--body)", color: "var(--soft)" }}>{why}</div>
    </div>
  );
}

function Small({ label, text }: { label: string; text: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <div style={{ font: "600 10px var(--body)", letterSpacing: ".12em", textTransform: "uppercase", color: "var(--muted)" }}>{label}</div>
      <p style={{ margin: 0, font: "400 14px/1.6 var(--body)" }}>{text}</p>
    </div>
  );
}

/** Moon disc lit by phase: fraction lit, right side when waxing. */
function MoonIcon({ fraction, waxing }: { fraction: number; waxing: boolean }) {
  const r = 26;
  const k = 1 - 2 * fraction; // terminator ellipse x-radius factor
  const rx = Math.abs(k) * r;
  const lit = waxing ? 1 : 0;
  // Lit limb half-circle + terminator half-ellipse.
  const sweepLimb = lit;
  const sweepTerm = fraction > 0.5 ? lit : 1 - lit;
  const d = `M30 4 A${r} ${r} 0 0 ${sweepLimb} 30 56 A${rx} ${r} 0 0 ${sweepTerm} 30 4z`;
  return (
    <svg aria-hidden="true" width="56" height="56" viewBox="0 0 60 60" style={{ flex: "none", filter: "drop-shadow(0 0 10px rgba(243,227,184,.45))" }}>
      <circle cx="30" cy="30" r={r} fill="#16263a" stroke="rgba(243,227,184,.35)" />
      <path d={d} fill="#f3e3b8" />
    </svg>
  );
}
