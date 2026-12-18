"use client";

import { useEffect, useState } from "react";
import { EngineError, Loading, Shell } from "@/components/Shell";
import { api } from "@/lib/api";
import type { ForecastMonth, ForecastYear } from "@/lib/types";
import { useTradition } from "@/lib/useTradition";

type View = "month" | "year";

export default function ForecastPage() {
  const [tradition, setTradition] = useTradition();
  const [view, setView] = useState<View>("month");
  const [month, setMonth] = useState<string | null>(null);
  const [year, setYear] = useState<number | null>(null);
  const [data, setData] = useState<ForecastMonth | ForecastYear | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    const q = view === "month" ? (month ? `&month=${month}` : "") : (year ? `&year=${year}` : "");
    api<ForecastMonth | ForecastYear>(`/forecast?view=${view}&tradition=${tradition}${q}`)
      .then((d) => !cancelled && setData(d))
      .catch((e) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, [tradition, view, month, year]);

  const ready = data && data.view === view && data.tradition === tradition ? data : null;

  return (
    <Shell kicker="Future" title="Forecast" tradition={tradition} onTradition={setTradition}>
      <main className="main" style={{ gap: 18 }}>
        <div role="group" aria-label="Forecast range" className="toggle" style={{ alignSelf: "center" }}>
          <button type="button" aria-pressed={view === "month"} onClick={() => setView("month")}>Month</button>
          <button type="button" aria-pressed={view === "year"} onClick={() => setView("year")}>Year</button>
        </div>
        {error ? <EngineError error={error} /> : !ready ? <Loading text="Looking ahead…" /> : ready.view === "month"
          ? <MonthView data={ready} go={setMonth} />
          : <YearView data={ready} go={setYear} />}
      </main>
    </Shell>
  );
}

function MonthView({ data, go }: { data: ForecastMonth; go: (m: string) => void }) {
  return (
    <>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <button type="button" className="round-btn" aria-label="Previous month" onClick={() => go(data.prev)}>‹</button>
        <div style={{ textAlign: "center" }}>
          <h2 style={{ margin: 0, font: "600 28px/1.1 var(--display)", color: "var(--cream)" }}>{data.title}</h2>
          <p style={{ margin: "4px 0 0", font: "500 12px var(--body)", color: "var(--muted)" }}>
            Theme of the month · <span style={{ color: "var(--gold-light)", letterSpacing: ".08em" }}>{data.word}</span>
          </p>
        </div>
        <button type="button" className="round-btn" aria-label="Next month" onClick={() => go(data.next)}>›</button>
      </div>
      <p style={{ margin: 0, font: "400 14px/1.65 var(--body)", color: "var(--text)" }}>{data.summary}</p>
      <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 10 }}>
        {data.items.map((m, i) => (
          <li key={i} className="card" style={{ display: "grid", gridTemplateColumns: "78px minmax(0, 1fr)", gap: 12, padding: "14px 16px" }}>
            <div style={{ font: "600 13px/1.3 var(--body)", color: "var(--gold-light)" }}>{m.date}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span className="ev-title">{m.title}</span>
              <span className="ev-tip">{m.note}</span>
              <span className="kind" style={{ color: m.color }}>{m.kind}</span>
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}

function YearView({ data, go }: { data: ForecastYear; go: (y: number) => void }) {
  const marks = data.items.filter((i) => i.pos !== undefined);
  return (
    <>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <button type="button" className="round-btn" aria-label="Previous year" onClick={() => go(data.prev)}>‹</button>
        <div style={{ textAlign: "center" }}>
          <p style={{ margin: 0, font: "500 12px var(--body)", color: "var(--muted)" }}>Your personal year · birthday to birthday</p>
          <h2 style={{ margin: "4px 0 0", font: "600 21px/1.15 var(--display)", color: "var(--cream)", whiteSpace: "nowrap" }}>{data.title}</h2>
        </div>
        <button type="button" className="round-btn" aria-label="Next year" onClick={() => go(data.next)}>›</button>
      </div>
      <p style={{ margin: "-6px 0 0", textAlign: "center", font: "600 44px/1 var(--display)", letterSpacing: ".08em", color: "var(--gold-light)", textShadow: "0 0 20px rgba(226,182,92,.4)" }}>
        {data.word}
      </p>
      <p style={{ margin: 0, font: "400 14px/1.65 var(--body)", color: "var(--text)" }}>{data.summary}</p>
      <div aria-hidden="true" style={{ position: "relative", height: 34, margin: "6px 8px" }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 16, height: 2, background: "rgba(226,182,92,.45)" }} />
        {marks.map((y, i) => (
          <div key={i} title={`${y.date}: ${y.title}`} style={{ position: "absolute", top: 11, left: `${y.pos}%`, width: 12, height: 12, marginLeft: -6, borderRadius: "50%", background: "#070d1a", border: `2px solid ${y.color}` }} />
        ))}
        <span style={{ position: "absolute", left: 0, top: -4, font: "500 10px var(--body)", color: "var(--muted)" }}>{data.axis[0]}</span>
        <span style={{ position: "absolute", left: "50%", top: -4, transform: "translateX(-50%)", font: "500 10px var(--body)", color: "var(--muted)" }}>{data.axis[1]}</span>
        <span style={{ position: "absolute", right: 0, top: -4, font: "500 10px var(--body)", color: "var(--muted)" }}>{data.axis[2]}</span>
      </div>
      <ol style={{ listStyle: "none", margin: 0, padding: "0 0 0 14px", borderLeft: "1px solid rgba(226,182,92,.35)", display: "flex", flexDirection: "column", gap: 18 }}>
        {data.items.map((y, i) => (
          <li key={i} style={{ position: "relative", paddingLeft: 10 }}>
            <span aria-hidden="true" style={{ position: "absolute", left: -21, top: 4, width: 11, height: 11, borderRadius: "50%", background: y.color, boxShadow: `0 0 10px ${y.color}99` }} />
            <div style={{ font: "600 12px var(--body)", letterSpacing: ".06em", color: "var(--gold-light)" }}>{y.date}</div>
            <div style={{ font: "600 15px/1.35 var(--body)", color: "var(--cream)" }}>{y.title}</div>
            <div className="ev-tip">{y.note}</div>
          </li>
        ))}
      </ol>
    </>
  );
}
