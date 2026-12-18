"use client";

import { useEffect, useState } from "react";
import { ChartKey } from "@/components/ChartKey";
import { Fold } from "@/components/Fold";
import { EngineError, Loading, Shell, TraditionToggle } from "@/components/Shell";
import { NorthIndianChart, TEAL, WesternWheel } from "@/components/SkyWheel";
import { Synastry } from "@/components/Synastry";
import { api, fmtMonth } from "@/lib/api";
import { glyph } from "@/lib/glyph";
import type { ChartResponse } from "@/lib/types";
import { useTradition } from "@/lib/useTradition";

/**
 * Chart, in the Today and Reflect style (Kat, 2026-12-18): no page title or intro text,
 * the Western/Vedic switch inside the chart card, details in gold all-caps folds.
 * Synastry lives at the bottom of this page instead of its own menu tab.
 */
function birthLine(b: ChartResponse["chart"]["birth"]) {
  const d = new Date(b.birth_utc);
  const date = d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: b.tz });
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: b.tz });
  return `${date} · ${b.time_unknown ? "time unknown" : time} · ${b.place.replace(/, USA$/, "").split(",")[0]}`;
}

export default function ChartPage() {
  const [tradition, setTradition] = useTradition();
  const [overlay, setOverlay] = useState(false);
  const [openPlacements, setOpenPlacements] = useState(false);
  const [data, setData] = useState<ChartResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    api<ChartResponse>(`/chart?tradition=${tradition}&overlay=${overlay}`)
      .then((d) => !cancelled && setData(d))
      .catch((e) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, [tradition, overlay]);

  const c = data && data.chart.tradition === tradition ? data.chart : null;
  const vedic = tradition === "vedic";

  return (
    <Shell kicker={"\u00a0"} title="Your natal chart">
      {error ? <EngineError error={error} /> : !c ? <Loading text="Drawing your chart…" /> : (
        <main className="main">
          <section className="card" aria-label="Your natal chart" style={{ alignItems: "stretch" }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, textAlign: "center" }}>
              <p style={{ margin: 0, font: "600 26px/1.15 var(--display)", color: "var(--cream)" }}>
                {vedic
                  ? `${c.lagna} Lagna · ${c.moon_sign} Moon · ${c.sun_sign} Sun`
                  : `${c.ascendant.sign} Rising · ${sign(c, "moon")} Moon · ${sign(c, "sun")} Sun`}
              </p>
              <p className="label" style={{ fontSize: 11, letterSpacing: ".16em" }}>{birthLine(c.birth)}</p>
            </div>
            <div style={{ display: "flex", justifyContent: "center" }}><TraditionToggle tradition={tradition} onTradition={setTradition} /></div>
            {vedic ? (
              <NorthIndianChart
                natal={c.planets.map((p) => ({ key: p.key, g: p.glyph, house: p.house }))}
                overlay={overlay && data?.sky ? data.sky.map((s) => ({ key: s.key, g: s.g, house: s.house_number })) : []}
                label={`Your Vedic chart, North Indian style, ${c.lagna} Lagna${overlay ? ", with today's planets in teal" : ""}.`} />
            ) : (
              <WesternWheel
                natal={{ asc: c.ascendant.lon, mc: c.midheaven.lon, cusps: c.cusps, planets: c.planets.map((p) => ({ key: p.key, g: p.glyph, lon: p.lon })) }}
                outer={overlay && data?.sky ? data.sky.map((s) => ({ key: s.key, g: s.g, lon: s.lon })) : undefined}
                label={`Your natal chart, ${c.ascendant.sign} rising${overlay ? ", with today's planets around it" : ""}.`} />
            )}
            <button type="button" className="pill" onClick={() => setOverlay(!overlay)} aria-pressed={overlay} style={{ alignSelf: "center", ["--pill" as string]: TEAL }}>
              <span aria-hidden="true" className="pill-dot" />
              {overlay ? "Hide today’s sky" : "Show today’s sky"}
            </button>
            <ChartKey vedic={vedic} lines={false} outer={overlay ? { label: "Today’s planets", color: TEAL, colorName: "teal" } : undefined} />
            {vedic && c.dasha && (
              <p style={{ margin: 0, font: "400 13px/1.5 var(--body)", color: "var(--soft)" }}>
                {c.dasha.mahadasha} Mahadasha to {fmtMonth(c.dasha.mahadasha_end)}, {c.dasha.antardasha} Antardasha to {fmtMonth(c.dasha.antardasha_end)}
              </p>
            )}
          </section>

          <Fold id="pl-h" title="Placements" open={openPlacements} setOpen={setOpenPlacements}>
            <div role="table" aria-label="Your placements" style={{ display: "flex", flexDirection: "column" }}>
              {c.planets.map((p) => (
                <Row key={p.key} g={p.glyph} name={p.name} retro={p.retrograde}
                  pos={`${p.dms.replace("'", "′")}${p.nakshatra ? ` · ${p.nakshatra}` : ""}`} house={p.house_label} />
              ))}
              {!c.time_unknown && (
                <Row g={vedic ? "AS" : "AC"} name={vedic ? "Lagna" : "Ascendant"}
                  pos={`${c.ascendant.dms.replace("'", "′")}${c.ascendant.nakshatra ? ` · ${c.ascendant.nakshatra}` : ""}`}
                  house={vedic ? "1 Tanu · Self" : "1 Self"} />
              )}
            </div>
          </Fold>

          <Synastry tradition={tradition} />

          <p className="muted" style={{ margin: 0, font: "400 11px/1.5 var(--body)", textAlign: "center" }}>
            {vedic ? "Sidereal · Lahiri ayanamsa · Whole sign houses · North Indian chart" : "Tropical · Placidus houses"}
          </p>
        </main>
      )}
    </Shell>
  );
}

function sign(c: ChartResponse["chart"], key: string) {
  return c.planets.find((p) => p.key === key)?.sign ?? "";
}

function Row({ g, name, pos, house, retro }: { g: string; name: string; pos: string; house: string; retro?: boolean }) {
  return (
    <div role="row" style={{ display: "grid", gridTemplateColumns: "28px minmax(0, 1fr) auto", alignItems: "center", gap: 10, minHeight: 48, padding: "8px 0", borderBottom: "1px solid rgba(226,182,92,.14)" }}>
      <span aria-hidden="true" style={{ font: "19px/1 serif", color: "var(--gold-light)", textAlign: "center" }}>{glyph(g)}</span>
      <div role="cell" style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
        <span style={{ font: "600 15px var(--body)", color: "var(--cream)", display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          {name}
          {retro && <span title="Retrograde" style={{ font: "600 10px var(--body)", letterSpacing: ".08em", color: "#e08a5c",
            border: "1px solid rgba(224,138,92,.6)", borderRadius: 999, padding: "1px 7px" }}>℞ RETRO</span>}
        </span>
        <span style={{ font: "400 13px var(--body)", color: "var(--soft)" }}>{pos}</span>
      </div>
      <span role="cell" style={{ font: "600 10px/1.3 var(--body)", letterSpacing: ".14em", textTransform: "uppercase", color: "#c9b58a", textAlign: "right" }}>{house}</span>
    </div>
  );
}
