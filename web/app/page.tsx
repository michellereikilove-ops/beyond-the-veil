"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { EngineError, Loading, Shell } from "@/components/Shell";
import { Reflection } from "@/components/Reflection";
import { NorthIndianChart, WesternWheel, type WheelLine } from "@/components/SkyWheel";
import { MoonIcon } from "@/components/MoonIcon";
import { Story } from "@/components/Story";
import { glyph } from "@/lib/glyph";
import { api, fmtMonth } from "@/lib/api";
import type { TodayReading } from "@/lib/types";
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
  const [open, setOpen] = useState(true);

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
    <Shell kicker={r?.weekday ?? "\u00a0"} title={r?.date_label ?? "Today"} tradition={tradition} onTradition={setTradition}
      shoot={r ? `${r.date}-${r.tradition}` : undefined} actions={<TodayActions />}>
      {error ? <EngineError error={error} /> : !r ? <Loading /> : <Reading r={r} open={open} setOpen={setOpen} />}
    </Shell>
  );
}

function Reading({ r, open, setOpen }: { r: TodayReading; open: boolean; setOpen: (v: boolean) => void }) {
  const vedic = r.tradition === "vedic";
  const { tags, keys } = journalTags(r);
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

      <Reflection date={`${r.date}`} word={r.word} tags={tags} keys={keys} prompt={r.contemplation} tradition={r.tradition} />

      {/* Sky over your chart */}
      <section className="card" aria-labelledby="sky-h">
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10 }}>
          <p id="sky-h" className="label">Today’s sky over your chart</p>
          <span className="muted" style={{ font: "500 12px var(--body)" }}>{vedic ? "Transits in teal" : "Inner natal · outer today"}</span>
        </div>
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
const PLANET_KEYS = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"];

/** Short sky tags and filter keys saved with a journal entry. */
function journalTags(r: TodayReading): { tags: string[]; keys: string[] } {
  const top = r.aspects.filter((a) => a.type !== "sky").slice(0, 2);
  const tags = top.map((a) => a.title.replace("your natal ", "").replace("your ", ""));
  const keys = new Set<string>();
  for (const a of top) for (const p of PLANET_KEYS) if (a.title.toLowerCase().includes(p)) keys.add(p);
  if (/new moon/i.test(r.moon.phase)) { tags.push("New Moon"); keys.add("newmoon"); }
  if (/full moon/i.test(r.moon.phase)) { tags.push("Full Moon"); keys.add("fullmoon"); }
  const retro = r.transits.filter((t) => t.retrograde && ["mercury", "venus", "mars"].includes(t.key));
  if (retro.length) { tags.push(`${retro[0].name} ℞`); keys.add("retro"); }
  return { tags, keys: [...keys] };
}

function TodayActions() {
  return (
    <>
      <Link href="/journal" className="icon-btn" aria-label="Journal">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" /><path d="M9 8h6M9 12h6" /></svg>
      </Link>
      <Link href="/settings" className="icon-btn" aria-label="Settings" title="Settings">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
        </svg>
      </Link>
    </>
  );
}
