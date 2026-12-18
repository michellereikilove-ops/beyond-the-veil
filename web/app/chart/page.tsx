"use client";

import { useEffect, useState } from "react";
import { EngineError, Loading, Shell } from "@/components/Shell";
import { NorthIndianChart, TEAL, WesternWheel } from "@/components/SkyWheel";
import { api, fmtDay, fmtMonth } from "@/lib/api";
import { glyph } from "@/lib/glyph";
import type { ChartResponse } from "@/lib/types";
import { useTradition } from "@/lib/useTradition";

function birthLine(b: ChartResponse["chart"]["birth"]) {
  const d = new Date(b.birth_utc);
  const date = d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: b.tz });
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: b.tz, timeZoneName: "short" });
  return `${date} · ${b.time_unknown ? "time unknown" : time} · ${b.place.replace(/, USA$/, "")}`;
}

export default function ChartPage() {
  const [tradition, setTradition] = useTradition();
  const [overlay, setOverlay] = useState(false);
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
    <Shell kicker="Natal chart" title={c?.birth.name ?? "Your chart"} tradition={tradition} onTradition={setTradition}
      sub={c ? birthLine(c.birth) : undefined}>
      {error ? <EngineError error={error} /> : !c ? <Loading text="Drawing your chart…" /> : (
        <main className="main" style={{ gap: 22 }}>
          <div style={{ padding: "10px 0", display: "flex", flexDirection: "column", gap: 14 }}>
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
            <button type="button" onClick={() => setOverlay(!overlay)} aria-pressed={overlay}
              style={{ alignSelf: "center", display: "inline-flex", alignItems: "center", gap: 8, minHeight: 44, padding: "0 16px", borderRadius: 999,
                border: `1px solid ${TEAL}`, background: overlay ? TEAL : "transparent", color: overlay ? "#0a1424" : TEAL, cursor: "pointer", font: "600 12px var(--body)" }}>
              {overlay ? "Hide today’s sky" : "Overlay today’s sky"}
            </button>
          </div>

          <div style={{ textAlign: "center", display: "flex", flexDirection: "column", gap: 6 }}>
            <p style={{ margin: 0, font: "600 22px/1.2 var(--display)", color: "var(--gold-light)" }}>
              {vedic
                ? `${c.lagna} Lagna · ${c.moon_sign} Moon · ${c.sun_sign} Sun`
                : `${c.ascendant.sign} Rising · ${sign(c, "moon")} Moon · ${sign(c, "sun")} Sun`}
            </p>
            <p className="muted" style={{ margin: 0, font: "400 12px var(--body)" }}>
              {vedic ? "Sidereal · Lahiri ayanamsa · Whole sign houses · North Indian chart" : "Tropical · Placidus houses"}
            </p>
          </div>

          {vedic && c.dasha && (
            <div className="card" style={{ padding: "14px 16px", gap: 4 }}>
              <p className="label">Current dasha</p>
              <p style={{ margin: 0, font: "600 15px var(--body)", color: "var(--cream)" }}>{c.dasha.mahadasha} Mahadasha · {c.dasha.antardasha} Antardasha</p>
              <p className="muted" style={{ margin: 0, font: "400 12px var(--body)" }}>
                {fmtDay(c.dasha.antardasha_start)} – {fmtDay(c.dasha.antardasha_end)} · {c.dasha.mahadasha} Mahadasha to {fmtMonth(c.dasha.mahadasha_end)}
              </p>
            </div>
          )}

          <section aria-labelledby="pl-h" style={{ display: "flex", flexDirection: "column" }}>
            <p id="pl-h" className="label" style={{ marginBottom: 6 }}>Placements</p>
            {c.planets.map((p) => (
              <Row key={p.key} g={p.glyph} name={p.name}
                pos={`${p.dms.replace("'", "′")}${p.retrograde ? " ℞" : ""}${p.nakshatra ? ` · ${p.nakshatra}` : ""}`} house={p.house_label} />
            ))}
            {!c.time_unknown && (
              <Row g={vedic ? "AS" : "AC"} name={vedic ? "Lagna" : "Ascendant"}
                pos={`${c.ascendant.dms.replace("'", "′")}${c.ascendant.nakshatra ? ` · ${c.ascendant.nakshatra}` : ""}`}
                house={vedic ? "1 Tanu · Self" : "1 Self"} />
            )}
          </section>
        </main>
      )}
    </Shell>
  );
}

function sign(c: ChartResponse["chart"], key: string) {
  return c.planets.find((p) => p.key === key)?.sign ?? "";
}

function Row({ g, name, pos, house }: { g: string; name: string; pos: string; house: string }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "34px minmax(0, 1fr) auto", alignItems: "center", gap: 10, minHeight: 48, padding: "6px 0", borderBottom: "1px solid rgba(226,182,92,.14)" }}>
      <span aria-hidden="true" style={{ font: "18px/1 serif", color: "var(--gold-light)", textAlign: "center" }}>{glyph(g)}</span>
      <div style={{ minWidth: 0 }}>
        <span style={{ font: "600 14px var(--body)", color: "var(--cream)" }}>{name}</span>{" "}
        <span style={{ font: "400 13px var(--body)", color: "var(--muted)" }}>{pos}</span>
      </div>
      <span style={{ font: "500 12px var(--body)", color: "#c9b58a", whiteSpace: "nowrap" }}>{house}</span>
    </div>
  );
}
