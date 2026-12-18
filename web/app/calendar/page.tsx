"use client";

import { useEffect, useRef, useState } from "react";
import { EngineError, Loading, Shell } from "@/components/Shell";
import { api } from "@/lib/api";
import type { CalendarDay, CalendarMonth, CalendarWeek, ForecastItem, ForecastMonth, ForecastYear, SkyEvent } from "@/lib/types";
import { useTradition } from "@/lib/useTradition";

/**
 * Calendar and Forecast on one page (Kat, 2026-12-18): Week, Month and Year.
 * Month pairs the calendar grid with the month's forecast (theme word, summary, key dates);
 * Year is the personal year, birthday to birthday, and each date opens its month.
 */
type View = "week" | "month" | "year";
type MonthData = { cal: CalendarMonth; fc: ForecastMonth };
type Data =
  | { view: "week"; tradition: string; week: CalendarWeek }
  | { view: "month"; tradition: string; month: MonthData }
  | { view: "year"; tradition: string; year: ForecastYear };

const VIEWS: { id: View; label: string }[] = [
  { id: "week", label: "Week" },
  { id: "month", label: "Month" },
  { id: "year", label: "Year" },
];

export default function CalendarPage() {
  const [tradition, setTradition] = useTradition();
  const [view, setView] = useState<View>("month");
  const [week, setWeek] = useState<string | null>(null); // any date in the week
  const [month, setMonth] = useState<string | null>(null); // YYYY-MM
  const [year, setYear] = useState<number | null>(null); // birthday's year
  const [sel, setSel] = useState<string | null>(null); // selected day in the month grid
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Old /forecast links land here with ?view=year or ?view=month.
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get("view");
    if (v === "week" || v === "month" || v === "year") setView(v);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    const t = `tradition=${tradition}`;
    const load: Promise<Data> =
      view === "week"
        ? api<CalendarWeek>(`/calendar?view=week&${t}${week ? `&date=${week}` : ""}`).then((w) => ({ view, tradition, week: w }))
        : view === "month"
          ? Promise.all([
              api<CalendarMonth>(`/calendar?view=month&${t}${month ? `&month=${month}` : ""}`),
              api<ForecastMonth>(`/forecast?view=month&${t}${month ? `&month=${month}` : ""}`),
            ]).then(([cal, fc]) => ({ view, tradition, month: { cal, fc } }))
          : api<ForecastYear>(`/forecast?view=year&${t}${year ? `&year=${year}` : ""}`).then((y) => ({ view, tradition, year: y }));
    load.then((d) => !cancelled && setData(d)).catch((e) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, [tradition, view, week, month, year]);

  const ready = data && data.view === view && data.tradition === tradition ? data : null;

  /** Jump from a week row or a year date to that day in the month grid. */
  const openDay = (iso: string) => {
    setMonth(iso.slice(0, 7));
    setSel(iso);
    setView("month");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <Shell kicker="Plan ahead" title="Calendar and forecast" tradition={tradition} onTradition={setTradition}>
      <main className="main" style={{ gap: 18 }}>
        <div role="group" aria-label="Range" className="toggle" style={{ alignSelf: "center" }}>
          {VIEWS.map((v) => (
            <button key={v.id} type="button" aria-pressed={view === v.id} onClick={() => setView(v.id)} style={{ minWidth: 70 }}>{v.label}</button>
          ))}
        </div>
        {error ? <EngineError error={error} /> : !ready ? <Loading text="Mapping the sky…" /> : ready.view === "week" ? (
          <Week data={ready.week} go={setWeek} openDay={openDay} />
        ) : ready.view === "month" ? (
          <Month data={ready.month} go={(m) => { setMonth(m); setSel(null); }} sel={sel} setSel={setSel} />
        ) : (
          <Year data={ready.year} go={setYear} openDay={openDay} />
        )}
      </main>
    </Shell>
  );
}

/* ---------- shared pieces ---------- */

function RangeHeader({ kicker, title, onPrev, onNext, prevLabel, nextLabel, onToday, small, word }: {
  kicker: string; title: string; onPrev: () => void; onNext: () => void; prevLabel: string; nextLabel: string;
  onToday?: () => void; small?: boolean; word?: string;
}) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
      <button type="button" className="round-btn" aria-label={prevLabel} onClick={onPrev}>‹</button>
      <div style={{ textAlign: "center", minWidth: 0 }}>
        <p className="label" style={{ fontSize: 10 }}>
          {kicker}{onToday && <> · <button type="button" className="link-btn" style={{ fontSize: 10, letterSpacing: ".1em" }} onClick={onToday}>BACK TO NOW</button></>}
        </p>
        <h2 style={{ margin: "4px 0 0", font: `600 ${small ? 22 : 28}px/1.1 var(--display)`, color: "var(--cream)" }}>{title}</h2>
        {word && (
          <p style={{ margin: "6px 0 0", font: "600 20px/1 var(--display)", letterSpacing: ".14em", color: "var(--gold-light)", textShadow: "0 0 16px rgba(226,182,92,.45)" }}>
            <span className="sr-only">Theme of the month: </span>{word}
          </p>
        )}
      </div>
      <button type="button" className="round-btn" aria-label={nextLabel} onClick={onNext}>›</button>
    </div>
  );
}

/** Theme word + summary: the forecast's heart, shared by Month and Year. */
function Theme({ label, word, summary }: { label: string; word?: string; summary: string }) {
  return (
    <section className="card" aria-label={label} style={{ alignItems: "center", textAlign: "center", gap: 10, padding: "22px 20px" }}>
      <p className="label" style={{ fontSize: 10 }}>{label}</p>
      {word && <p style={{ margin: 0, font: "600 40px/1 var(--display)", letterSpacing: ".1em", color: "var(--gold-light)", textShadow: "0 0 22px rgba(226,182,92,.45)" }}>
        {word}
      </p>}
      <Star />
      <p style={{ margin: 0, font: "400 14px/1.65 var(--body)", color: "var(--text)", textAlign: "left" }}>{summary}</p>
    </section>
  );
}

function Star() {
  return (
    <svg aria-hidden="true" width="120" height="12" viewBox="0 0 120 12">
      <path d="M0 6h50M70 6h50" stroke="rgba(226,182,92,.45)" strokeWidth="1" />
      <path d="M60 0l1.5 4.5L66 6l-4.5 1.5L60 12l-1.5-4.5L54 6l4.5-1.5z" fill="#f3d48f" />
    </svg>
  );
}

function Fold({ title, count, children, defaultOpen = false }: {
  title: string; count?: number; children: React.ReactNode; defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="card"
        style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 52, padding: "0 18px", color: "var(--cream)", cursor: "pointer", textAlign: "left" }}>
        <span className="label" style={{ fontSize: 13 }}>
          {title}{count !== undefined && <span style={{ color: "var(--muted)", marginLeft: 8, letterSpacing: ".08em" }}>{count}</span>}
        </span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--gold)" strokeWidth="2" aria-hidden="true"
          style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform .2s" }}><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {open && children}
    </section>
  );
}

function Legend({ items }: { items: { kind: string; color: string }[] }) {
  return (
    <div className="legend" aria-label="Event types" style={{ justifyContent: "center" }}>
      {items.map((l) => (
        <span key={l.kind} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
          <span aria-hidden="true" style={{ width: 7, height: 7, borderRadius: "50%", background: l.color }} />{l.kind}
        </span>
      ))}
    </div>
  );
}

/** One sky event with a colored rail on the left. */
function EventLine({ e }: { e: SkyEvent }) {
  return (
    <div className="ev" style={{ borderColor: e.color }}>
      <span className="kind" style={{ color: e.color }}>{e.eclipse ? "Eclipse" : e.kind}{e.time && !e.title.includes(e.time) ? <span className="muted" style={{ marginLeft: 8, letterSpacing: ".04em" }}>{e.time}</span> : null}</span>
      <span className="ev-title">{e.title}</span>
      <span className="ev-tip">{e.tip}</span>
    </div>
  );
}

/** New / Full Moon glyph for grid cells and week rows. */
function lunarMark(events: SkyEvent[]): string | null {
  const l = events.find((e) => e.kind === "Lunation" && e.phase);
  if (!l) return null;
  if (l.phase!.startsWith("New")) return "●";
  if (l.phase!.startsWith("Full")) return "○";
  return null;
}

function shortDate(iso: string, withYear: boolean) {
  return new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", ...(withYear ? { year: "numeric" } : {}) });
}

function bandDates(start: string | null, end: string | null) {
  const s = start ? shortDate(start, !!end && start.slice(0, 4) !== end.slice(0, 4)) : "earlier";
  const e = end ? shortDate(end, true) : "later";
  return `${s} → ${e}`;
}

/* ---------- Week ---------- */

function Week({ data, go, openDay }: { data: CalendarWeek; go: (d: string | null) => void; openDay: (iso: string) => void }) {
  return (
    <>
      <RangeHeader kicker={data.is_current ? "This week" : "Week"} title={data.title}
        onPrev={() => go(data.prev)} onNext={() => go(data.next)} prevLabel="Previous week" nextLabel="Next week"
        onToday={data.is_current ? undefined : () => go(null)} />
      {data.plan.length > 0 && (
        <section className="card" style={{ padding: 18, gap: 10 }} aria-label="Plan this week">
          <p className="label" style={{ fontSize: 11 }}>Plan this week</p>
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 8 }}>
            {data.plan.map((p) => (
              <li key={p.label} style={{ font: "400 13px/1.55 var(--body)", color: "var(--text)" }}>
                <span style={{ color: p.color, fontWeight: 600 }}>{p.label}</span> · {p.text}
              </li>
            ))}
          </ul>
        </section>
      )}
      <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 10 }}>
        {data.days.map((d) => <WeekRow key={d.date} d={d} today={d.date === data.today} openDay={openDay} />)}
      </ol>
      <Legend items={data.legend} />
    </>
  );
}

function WeekRow({ d, today, openDay }: { d: CalendarDay; today: boolean; openDay: (iso: string) => void }) {
  const moon = lunarMark(d.events);
  return (
    <li aria-current={today ? "date" : undefined} className="week-row" data-today={today}>
      <button type="button" className="week-date" onClick={() => openDay(d.date)} aria-label={`Open ${d.dow} ${d.n} in the month`}>
        <span style={{ font: "600 10px var(--body)", letterSpacing: ".12em", textTransform: "uppercase", color: today ? "var(--gold)" : "var(--muted)" }}>{today ? "Today" : d.dow}</span>
        <span style={{ font: "600 26px/1 var(--display)", color: "var(--gold-light)" }}>{d.n}</span>
        {moon && <span aria-hidden="true" style={{ color: "var(--gold-light)", fontSize: 11 }}>{moon}</span>}
      </button>
      <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 12, justifyContent: "center" }}>
        {d.events.length === 0
          ? <span className="muted" style={{ font: "italic 400 14px var(--display)" }}>Quiet sky. Follow your own rhythm.</span>
          : d.events.map((e) => <EventLine key={e.id} e={e} />)}
      </div>
    </li>
  );
}

/* ---------- Month: calendar grid + month forecast ---------- */

const DOWS = ["S", "M", "T", "W", "T", "F", "S"];

function Month({ data, go, sel, setSel }: {
  data: MonthData; go: (m: string | null) => void; sel: string | null; setSel: (d: string) => void;
}) {
  const { cal, fc } = data;
  const gridRef = useRef<HTMLDivElement>(null);
  const inMonth = cal.today.slice(0, 7) === cal.month;
  const selected = sel && sel.startsWith(cal.month) ? sel : inMonth ? cal.today : cal.days[0].date;
  const day = cal.days.find((d) => d.date === selected)!;
  const cells: (CalendarDay | null)[] = [...Array(cal.first_weekday).fill(null), ...cal.days];
  while (cells.length % 7) cells.push(null);
  const monthName = cal.title.split(" ")[0];

  const pick = (iso: string) => {
    setSel(iso);
    gridRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <RangeHeader kicker={inMonth ? "This month" : "Month"} title={cal.title}
        onPrev={() => go(cal.prev)} onNext={() => go(cal.next)} prevLabel="Previous month" nextLabel="Next month"
        onToday={inMonth ? undefined : () => go(null)} word={fc.word} />

      <div ref={gridRef} className="card" style={{ padding: "14px 12px 16px", gap: 12, scrollMarginTop: 80 }}>
        <div role="group" aria-label={cal.title} style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 4 }}>
          {DOWS.map((d, i) => <div key={i} aria-hidden="true" style={{ textAlign: "center", padding: "2px 0 6px", font: "600 10px var(--body)", letterSpacing: ".12em", color: "var(--gold)" }}>{d}</div>)}
          {cells.map((c, i) => {
            if (c === null) return <div key={`b${i}`} aria-hidden="true" style={{ minHeight: 52 }} />;
            const moon = lunarMark(c.events);
            return (
              <button key={c.date} type="button" className="day-cell" aria-pressed={c.date === selected} data-today={c.date === cal.today}
                data-busy={c.events.length >= 3} onClick={() => setSel(c.date)}
                aria-label={`${monthName} ${c.n}${c.date === cal.today ? ", today" : ""}${c.events.length ? `, ${c.events.length} event${c.events.length > 1 ? "s" : ""}` : ""}`}>
                <span style={{ position: "relative" }}>
                  {c.n}
                  {moon && <span aria-hidden="true" className="moon-mark">{moon}</span>}
                </span>
                <span style={{ display: "flex", gap: 3, minHeight: 6 }}>
                  {c.events.slice(0, 3).map((e) => <span key={e.id} style={{ width: 6, height: 6, borderRadius: "50%", background: e.color, boxShadow: c.date === selected ? "0 0 0 1px #0a1424" : `0 0 6px ${e.color}88` }} />)}
                </span>
              </button>
            );
          })}
        </div>
        <Legend items={cal.legend} />
      </div>

      <section className="card" style={{ padding: 18, gap: 14 }} aria-live="polite">
        <p className="label" style={{ fontSize: 11 }}>
          {day.dow} · {monthName} {day.n}{day.date === cal.today ? <span style={{ color: "var(--gold-light)" }}> · Today</span> : ""}
        </p>
        {day.events.length === 0
          ? <span className="muted" style={{ font: "italic 400 15px var(--display)" }}>A quiet sky. Tap a day with dots to see what’s coming.</span>
          : day.events.map((e) => <EventLine key={e.id} e={e} />)}
      </section>

      <Theme label={`${monthName} ahead`} summary={fc.summary} />

      {fc.items.length > 0 && (
        <Fold title="Key dates" count={fc.items.length}>
          <Timeline items={fc.items} onPick={pick} selected={selected} />
        </Fold>
      )}

      <Fold title="Retrogrades" count={cal.bands.length}>
        <div className="card" style={{ padding: 18, gap: 16 }}>
          {cal.bands.length === 0 && <span className="muted" style={{ font: "400 13px var(--body)" }}>Every planet moves direct this month.</span>}
          {cal.bands.map((b) => (
            <div key={`${b.body}${b.start}`} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, font: "600 13px var(--body)", color: "var(--cream)" }}>
                <span>{b.name} <span className="muted" style={{ fontWeight: 400 }}>in {b.sign}</span></span>
                <span className="muted" style={{ fontWeight: 400, whiteSpace: "nowrap" }}>{bandDates(b.start, b.end)}</span>
              </div>
              <div style={{ position: "relative", height: 6, borderRadius: 3, background: "rgba(159,176,191,.16)" }}>
                <div style={{ position: "absolute", top: 0, bottom: 0, left: `${b.left}%`, width: `${b.width}%`, borderRadius: 3, background: "#b79cf0", boxShadow: "0 0 8px rgba(183,156,240,.5)" }} />
              </div>
              <span className="ev-tip" style={{ fontSize: 12 }}>{b.tip}</span>
            </div>
          ))}
          {cal.mercury_note && (
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ font: "600 13px var(--body)", color: "var(--cream)" }}>Mercury</span>
              <span className="ev-tip" style={{ fontSize: 12 }}>{cal.mercury_note} Clear for contracts, travel and new tech.</span>
            </div>
          )}
        </div>
      </Fold>
    </>
  );
}

/** Vertical gold timeline of forecast dates; tapping one opens that day. */
function Timeline({ items, onPick, selected }: { items: ForecastItem[]; onPick: (iso: string) => void; selected?: string }) {
  return (
    <ol className="timeline">
      {items.map((y, i) => {
        const inner = (
          <>
            <span aria-hidden="true" className="tl-dot" style={{ background: y.color, boxShadow: `0 0 10px ${y.color}99` }} />
            <span style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
              <span style={{ font: "600 12px var(--body)", letterSpacing: ".06em", color: "var(--gold-light)" }}>{y.date}</span>
              <span className="kind" style={{ color: y.color }}>{y.kind}</span>
            </span>
            <span style={{ font: "600 15px/1.35 var(--body)", color: "var(--cream)" }}>{y.title}</span>
            <span className="ev-tip">{y.note}</span>
          </>
        );
        return (
          <li key={i}>
            {y.iso
              ? <button type="button" className="tl-item" aria-pressed={selected === y.iso} onClick={() => onPick(y.iso!)}>{inner}</button>
              : <div className="tl-item">{inner}</div>}
          </li>
        );
      })}
    </ol>
  );
}

/* ---------- Year: birthday to birthday ---------- */

function Year({ data, go, openDay }: { data: ForecastYear; go: (y: number) => void; openDay: (iso: string) => void }) {
  const marks = data.items.filter((i) => i.pos !== undefined);
  // Group the year's dates by month so it reads like a calendar.
  const groups: { key: string; label: string; items: ForecastItem[] }[] = [];
  for (const it of data.items) {
    const key = it.iso ? it.iso.slice(0, 7) : "other";
    const label = it.iso ? new Date(it.iso + "T12:00:00").toLocaleDateString("en-US", { month: "long", year: "numeric" }) : "Through the year";
    const g = groups.find((x) => x.key === key);
    if (g) g.items.push(it); else groups.push({ key, label, items: [it] });
  }
  return (
    <>
      <RangeHeader kicker="Birthday to birthday" title={data.title} small
        onPrev={() => go(data.prev)} onNext={() => go(data.next)} prevLabel="Previous year" nextLabel="Next year" />
      <Theme label="Your personal year" word={data.word} summary={data.summary} />
      <div className="card" style={{ padding: "18px 18px 14px", gap: 8 }} aria-label="The year at a glance">
        <div style={{ position: "relative", height: 26, margin: "0 6px" }}>
          <div aria-hidden="true" style={{ position: "absolute", left: 0, right: 0, top: 12, height: 2, background: "linear-gradient(90deg, rgba(226,182,92,.25), rgba(226,182,92,.7), rgba(226,182,92,.25))" }} />
          {marks.map((y, i) => (
            <button key={i} type="button" title={`${y.date}: ${y.title}`} aria-label={`${y.date}: ${y.title}`}
              onClick={() => y.iso && openDay(y.iso)}
              style={{ position: "absolute", top: 6, left: `${y.pos}%`, width: 14, height: 14, marginLeft: -7, padding: 0, cursor: "pointer", borderRadius: "50%", background: "#070d1a", border: `2px solid ${y.color}`, boxShadow: `0 0 8px ${y.color}88` }} />
          ))}
        </div>
        <div aria-hidden="true" style={{ display: "flex", justifyContent: "space-between", font: "500 10px var(--body)", color: "var(--muted)" }}>
          {data.axis.map((a, i) => <span key={i}>{a}</span>)}
        </div>
        <p className="muted" style={{ margin: 0, font: "400 11px var(--body)", textAlign: "center" }}>Tap any date to open it in the month calendar.</p>
      </div>
      {groups.map((g) => (
        <section key={g.key} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <p className="label" style={{ fontSize: 11 }}>{g.label}</p>
          <Timeline items={g.items} onPick={openDay} />
        </section>
      ))}
    </>
  );
}
