"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { deleteEntry, keysOf, loadJournal, type JournalEntry } from "@/lib/journal";

const BASE_FILTERS: [string, string][] = [["all", "All"], ["newmoon", "New Moons"], ["fullmoon", "Full Moons"], ["retro", "Retrogrades"]];
const PLANETS = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"];

function cap(s: string) { return s[0].toUpperCase() + s.slice(1); }

function dateLabel(iso: string) {
  return new Date(iso + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
}

/** Past reflections, with filters, export and delete. Lives on Reflect (Kat, 2026-12-18). */
export function JournalEntries({ refreshKey = 0 }: { refreshKey?: number }) {
  const [entries, setEntries] = useState<JournalEntry[] | null>(null);
  const [filter, setFilter] = useState("all");
  const [confirm, setConfirm] = useState<string | null>(null);

  useEffect(() => {
    loadJournal()
      .then((all) => setEntries(Object.values(all).sort((a, b) => b.date.localeCompare(a.date))))
      .catch(() => setEntries([]));
  }, [refreshKey]);

  const filters = useMemo(() => {
    const seen = new Set((entries ?? []).flatMap(keysOf));
    const planetFilters = PLANETS.filter((p) => seen.has(p)).map((p): [string, string] => [p, `${cap(p)} days`]);
    return [...BASE_FILTERS, ...planetFilters];
  }, [entries]);

  const shown = (entries ?? []).filter((e) => filter === "all" || keysOf(e).includes(filter));

  async function remove(date: string) {
    await deleteEntry(date).catch(() => undefined);
    setEntries((es) => (es ?? []).filter((e) => e.date !== date));
    setConfirm(null);
  }

  function exportAll() {
    const blob = new Blob([JSON.stringify(entries ?? [], null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `beyondtheveil-journal-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div role="group" aria-label="Filter entries" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {filters.map(([k, label]) => (
            <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)} className="chip">{label}</button>
          ))}
        </div>
        {entries === null ? null : entries.length === 0 ? (
          <div className="card" style={{ gap: 10 }}>
            <p className="label">No entries yet</p>
            <p style={{ margin: 0, font: "400 14px/1.6 var(--body)" }}>Write your first reflection above. It will appear here with its Word and sky.</p>
          </div>
        ) : (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <p className="muted" style={{ margin: 0, font: "500 12px var(--body)" }} aria-live="polite">{shown.length} {shown.length === 1 ? "entry" : "entries"}</p>
              <button type="button" className="link-btn" onClick={exportAll}>Export all</button>
            </div>
            {shown.map((e) => (
              <article key={e.date} className="card" style={{ padding: "16px 18px", gap: 8 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
                  <Link href={`/?date=${e.date}`} style={{ font: "500 12px var(--body)", color: "var(--muted)" }}>{dateLabel(e.date)}</Link>
                  <span style={{ font: "600 20px/1 var(--display)", letterSpacing: ".08em", color: "var(--gold-light)" }}>{e.word}</span>
                </div>
                {e.prompt && <p style={{ margin: 0, font: "italic 500 16px/1.4 var(--display)", color: "#c9b58a" }}>{e.prompt}</p>}
                {e.mood && <span className="tag" style={{ alignSelf: "flex-start", color: "var(--gold-light)" }}>Energy · {e.mood}</span>}
                {e.shared && <span className="tag" style={{ alignSelf: "flex-start" }}>Shared the day&apos;s sky</span>}
                {e.text && <p style={{ margin: 0, font: "400 14px/1.6 var(--body)", color: "#e6e9ee", whiteSpace: "pre-wrap" }}>{e.text}</p>}
                {e.evening && (
                  <p style={{ margin: 0, font: "400 14px/1.6 var(--body)", color: "#c3ccd5", whiteSpace: "pre-wrap" }}>
                    <span className="label" style={{ fontSize: 9, marginRight: 8 }}>Evening</span>{e.evening}
                  </p>
                )}
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
                  {e.tags.map((t) => <span key={t} className="tag">{t}</span>)}
                  <span style={{ flex: 1 }} />
                  {confirm === e.date ? (
                    <span style={{ display: "inline-flex", gap: 10, font: "500 12px var(--body)" }}>
                      Delete this entry?
                      <button type="button" className="link-btn" onClick={() => remove(e.date)}>Delete</button>
                      <button type="button" className="link-btn" onClick={() => setConfirm(null)}>Keep</button>
                    </span>
                  ) : (
                    <button type="button" className="link-btn" style={{ color: "var(--muted)" }} onClick={() => setConfirm(e.date)} aria-label={`Delete entry for ${dateLabel(e.date)}`}>Delete</button>
                  )}
                </div>
              </article>
            ))}
          </>
        )}
    </div>
  );
}
