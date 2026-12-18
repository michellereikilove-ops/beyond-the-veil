"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { EngineError, Loading, Shell } from "@/components/Shell";
import { WordHero } from "@/components/WordHero";
import { TodayActions } from "@/components/TodayActions";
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
  const [openAspects, setOpenAspects] = useState(true);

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
      {error ? <EngineError error={error} /> : !r ? <Loading /> : <Reading r={r} open={open} setOpen={setOpen} openAspects={openAspects} setOpenAspects={setOpenAspects} />}
    </Shell>
  );
}

function Reading({ r, open, setOpen, openAspects, setOpenAspects }: {
  r: TodayReading; open: boolean; setOpen: (v: boolean) => void; openAspects: boolean; setOpenAspects: (v: boolean) => void;
}) {
  const vedic = r.tradition === "vedic";
  return (
    <main className="main">
      <WordHero word={r.word} />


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

      {/* Transits in detail */}
      <Fold id="tr-h" title="Transits in detail" open={open} setOpen={setOpen}>
            <HouseGrid transits={r.transits} />
      </Fold>

      {/* The story of today: energy summary + weather report, one play button */}
      <Story text={r.story} title="The story of today" listenText="Listen to today’s story" intro={r.todays} />

      {/* Key aspects */}
      <Fold id="ka-h" title="Key aspects" open={openAspects} setOpen={setOpenAspects}>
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




const SIGN_GLYPH: Record<string, string> = {
  Aries: "♈", Taurus: "♉", Gemini: "♊", Cancer: "♋", Leo: "♌", Virgo: "♍",
  Libra: "♎", Scorpio: "♏", Sagittarius: "♐", Capricorn: "♑", Aquarius: "♒", Pisces: "♓",
};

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
        <span id={id} style={{ font: "600 15px var(--body)" }}>{title}</span>
        <span style={{ font: "500 13px var(--body)", color: "var(--gold)" }}>{open ? "Hide" : "Show"}</span>
      </button>
      {open && children}
    </section>
  );
}
