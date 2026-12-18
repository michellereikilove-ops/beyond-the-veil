"use client";

import { useEffect, useState } from "react";
import { EngineError, Loading, Shell } from "@/components/Shell";
import { api } from "@/lib/api";
import type { CalendarDay, CalendarMonth, CalendarWeek, SkyEvent } from "@/lib/types";
import { useTradition } from "@/lib/useTradition";

type View = "week" | "month";

export default function CalendarPage() {
  const [tradition, setTradition] = useTradition();
  const [view, setView] = useState<View>("week");
  const [week, setWeek] = useState<string | null>(null); // any date in the week
  const [month, setMonth] = useState<string | null>(null); // YYYY-MM
  const [data, setData] = useState<CalendarWeek | CalendarMonth | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sel, setSel] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    const q = view === "week" ? (week ? `&date=${week}` : "") : (month ? `&month=${month}` : "");
    api<CalendarWeek | CalendarMonth>(`/calendar?view=${view}&tradition=${tradition}${q}`)
      .then((d) => !cancelled && setData(d))
      .catch((e) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, [tradition, view, week, month]);

  const ready = data && data.view === view && data.tradition === tradition ? data : null;

  return (
    <Shell kicker="Plan ahead" title="Calendar" tradition={tradition} onTradition={setTradition}>
      <main className="main" style={{ gap: 16 }}>
        <div role="group" aria-label="Calendar range" className="toggle" style={{ alignSelf: "center" }}>
          <button type="button" aria-pressed={view === "week"} onClick={() => setView("week")}>Week</button>
          <button type="button" aria-pressed={view === "month"} onClick={() => setView("month")}>Month</button>
        </div>
        {error ? <EngineError error={error} /> : !ready ? <Loading text="Mapping the sky…" /> : ready.view === "week" ? (
          <Week data={ready} go={setWeek} />
        ) : (
          <Month data={ready} go={(m) => { setMonth(m); setSel(null); }} sel={sel} setSel={setSel} />
        )}
      </main>
    </Shell>
  );
}

function RangeHeader({ kicker, title, onPrev, onNext, prevLabel, nextLabel, onToday }: {
  kicker: string; title: string; onPrev: () => void; onNext: () => void; prevLabel: string; nextLabel: string; onToday?: () => void;
}) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
      <button type="button" className="round-btn" aria-label={prevLabel} onClick={onPrev}>‹</button>
      <div style={{ textAlign: "center" }}>
        <p style={{ margin: 0, font: "500 12px var(--body)", color: "var(--muted)" }}>
          {kicker}{onToday && <> · <button type="button" className="link-btn" onClick={onToday}>Back to today</button></>}
        </p>
        <h2 style={{ margin: "2px 0 0", font: "600 28px/1.1 var(--display)", color: "var(--cream)" }}>{title}</h2>
      </div>
      <button type="button" className="round-btn" aria-label={nextLabel} onClick={onNext}>›</button>
    </div>
  );
}

function Legend({ items }: { items: { kind: string; color: string }[] }) {
  return (
    <div className="legend" aria-label="Event types">
      {items.map((l) => <span key={l.kind}><span aria-hidden="true" style={{ color: l.color }}>●</span> {l.kind}</span>)}
    </div>
  );
}

function EventLine({ e }: { e: SkyEvent }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
      <span className="kind" style={{ color: e.color }}>{e.eclipse ? "Eclipse" : e.kind}</span>
      <span className="ev-title">{e.title}</span>
      <span className="ev-tip">{e.tip}</span>
    </div>
  );
}

function Week({ data, go }: { data: CalendarWeek; go: (d: string | null) => void }) {
  return (
    <>
      <RangeHeader kicker={data.is_current ? "This week" : "Week"} title={data.title}
        onPrev={() => go(data.prev)} onNext={() => go(data.next)} prevLabel="Previous week" nextLabel="Next week"
        onToday={data.is_current ? undefined : () => go(null)} />
      {data.plan.length > 0 && (
        <section className="card" style={{ padding: 16, gap: 8 }} aria-label="Plan this week">
          <p className="label">Plan this week</p>
          <p style={{ margin: 0, font: "400 13px/1.55 var(--body)", color: "var(--text)" }}>
            {data.plan.map((p) => (
              <span key={p.label}><span style={{ color: p.color, fontWeight: 600 }}>{p.label}:</span> {p.text} </span>
            ))}
          </p>
        </section>
      )}
      <Legend items={data.legend} />
      <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 12 }}>
        {data.days.map((d) => <WeekRow key={d.date} d={d} today={d.date === data.today} />)}
      </ol>
    </>
  );
}

function WeekRow({ d, today }: { d: CalendarDay; today: boolean }) {
  return (
    <li aria-current={today ? "date" : undefined} style={{
      display: "grid", gridTemplateColumns: "48px minmax(0, 1fr)", gap: 12, padding: "12px 14px", borderRadius: 16,
      background: today ? "rgba(226,182,92,.12)" : "rgba(10,24,40,.72)", border: `1px solid ${today ? "var(--gold)" : "rgba(226,182,92,.28)"}`,
    }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ font: "600 11px var(--body)", letterSpacing: ".08em", textTransform: "uppercase", color: "var(--muted)" }}>{d.dow}</div>
        <div style={{ font: "600 24px/1.1 var(--display)", color: "var(--gold-light)" }}>{d.n}</div>
      </div>
      <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 10, justifyContent: "center" }}>
        {d.events.length === 0
          ? <span className="muted" style={{ font: "400 13px var(--body)" }}>Quiet sky. Follow your own rhythm.</span>
          : d.events.map((e) => <EventLine key={e.id} e={e} />)}
      </div>
    </li>
  );
}

const DOWS = ["S", "M", "T", "W", "T", "F", "S"];

function Month({ data, go, sel, setSel }: {
  data: CalendarMonth; go: (m: string | null) => void; sel: string | null; setSel: (d: string) => void;
}) {
  const inMonth = data.today.slice(0, 7) === data.month;
  const selected = sel && sel.startsWith(data.month) ? sel : inMonth ? data.today : data.days[0].date;
  const day = data.days.find((d) => d.date === selected)!;
  const cells: (CalendarDay | null)[] = [...Array(data.first_weekday).fill(null), ...data.days];
  while (cells.length % 7) cells.push(null);
  const monthName = data.title.split(" ")[0];
  return (
    <>
      <RangeHeader kicker={inMonth ? "This month" : "Month"} title={data.title}
        onPrev={() => go(data.prev)} onNext={() => go(data.next)} prevLabel="Previous month" nextLabel="Next month"
        onToday={inMonth ? undefined : () => go(null)} />
      <div className="card" style={{ padding: 14 }}>
        <div role="group" aria-label={data.title} style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 4 }}>
          {DOWS.map((d, i) => <div key={i} aria-hidden="true" style={{ textAlign: "center", padding: "4px 0 8px", font: "600 11px var(--body)", color: "var(--muted)" }}>{d}</div>)}
          {cells.map((c, i) => c === null ? <div key={`b${i}`} aria-hidden="true" style={{ minHeight: 48 }} /> : (
            <button key={c.date} type="button" className="day-cell" aria-pressed={c.date === selected} data-today={c.date === data.today}
              onClick={() => setSel(c.date)}
              aria-label={`${monthName} ${c.n}${c.events.length ? `, ${c.events.length} event${c.events.length > 1 ? "s" : ""}` : ""}`}>
              {c.n}
              <span style={{ display: "flex", gap: 3, minHeight: 6 }}>
                {c.events.slice(0, 3).map((e) => <span key={e.id} style={{ width: 6, height: 6, borderRadius: "50%", background: e.color, boxShadow: c.date === selected ? "0 0 0 1px #0a1424" : undefined }} />)}
              </span>
            </button>
          ))}
        </div>
      </div>
      <Legend items={data.legend} />
      <section className="card" style={{ padding: 16, gap: 12 }} aria-live="polite">
        <p className="label">{monthName} {day.n}{day.date === data.today ? " · Today" : ""}</p>
        {day.events.length === 0
          ? <span className="muted" style={{ font: "400 13px var(--body)" }}>No major events. Tap a day with dots to see what’s coming.</span>
          : day.events.map((e) => <EventLine key={e.id} e={e} />)}
      </section>
      <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <p className="label">Retrogrades and stations in effect</p>
        {data.bands.length === 0 && <span className="muted" style={{ font: "400 13px var(--body)" }}>Every planet moves direct this month.</span>}
        {data.bands.map((b) => (
          <div key={`${b.body}${b.start}`} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, font: "600 13px var(--body)", color: "var(--cream)" }}>
              <span>{b.name} <span className="muted" style={{ fontWeight: 400 }}>in {b.sign}</span></span>
              <span className="muted" style={{ fontWeight: 400 }}>{bandDates(b.start, b.end)}</span>
            </div>
            <div style={{ position: "relative", height: 8, borderRadius: 4, background: "rgba(159,176,191,.18)" }}>
              <div style={{ position: "absolute", top: 0, bottom: 0, left: `${b.left}%`, width: `${b.width}%`, borderRadius: 4, background: "#b79cf0" }} />
            </div>
            <span style={{ font: "400 12px/1.45 var(--body)", color: "#b8c3cd" }}>{b.tip}</span>
          </div>
        ))}
        {data.mercury_note && (
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ font: "600 13px var(--body)", color: "var(--cream)" }}>Mercury</span>
            <span style={{ font: "400 12px/1.45 var(--body)", color: "#b8c3cd" }}>{data.mercury_note} Clear for contracts, travel and new tech.</span>
          </div>
        )}
      </section>
    </>
  );
}

function shortDate(iso: string, withYear: boolean) {
  return new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", ...(withYear ? { year: "numeric" } : {}) });
}

function bandDates(start: string | null, end: string | null) {
  const s = start ? shortDate(start, !!end && start.slice(0, 4) !== end.slice(0, 4)) : "earlier";
  const e = end ? shortDate(end, true) : "later";
  return `${s} → ${e}`;
}
