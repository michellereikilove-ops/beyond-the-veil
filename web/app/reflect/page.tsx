"use client";

import { useEffect, useState } from "react";
import { EngineError, Loading, Shell } from "@/components/Shell";
import { JournalEntries } from "@/components/JournalEntries";
import { StarStreak } from "@/components/StarStreak";
import { BODY_FOCUS } from "@/lib/bodyFocus";
import { Reflection } from "@/components/Reflection";
import { WordHero } from "@/components/WordHero";
import { api } from "@/lib/api";
import { journalTags } from "@/lib/journalTags";
import type { TodayReading } from "@/lib/types";
import { useTradition } from "@/lib/useTradition";

/** Reflect: the day's Word, Quote, journal box with contemplation, practice, and past reflections. */
export default function ReflectPage() {
  // No Western/Vedic switch here (Kat, 2026-12-18): Reflect follows the tradition chosen on Today.
  const [tradition] = useTradition();
  const [reading, setReading] = useState<TodayReading | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    const date = new URLSearchParams(window.location.search).get("date");
    const q = new URLSearchParams({ tradition });
    if (date) q.set("date", date);
    api<TodayReading>(`/today?${q}`)
      .then((d) => !cancelled && setReading(d))
      .catch((e) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, [tradition]);

  const r = reading && reading.tradition === tradition ? reading : null;
  return (
    <Shell kicker={r?.weekday ?? "\u00a0"} title="Reflect"
      shoot={r ? `${r.date}-${r.tradition}` : undefined}>
      {error ? <EngineError error={error} /> : !r ? <Loading /> : <Body r={r} />}
    </Shell>
  );
}

function Body({ r }: { r: TodayReading }) {
  const { tags, keys } = journalTags(r);
  const [refresh, setRefresh] = useState(0);
  const [showPast, setShowPast] = useState(false);
  const [evening, setEvening] = useState(false);
  useEffect(() => {
    // Arriving at #past (old journal links, or the link in the journal box) opens the past reflections.
    const open = () => { if (window.location.hash === "#past") setShowPast(true); };
    open();
    window.addEventListener("hashchange", open);
    // Evening close from 6 PM until 4 AM, on this device's clock.
    const h = new Date().getHours();
    setEvening(h >= 18 || h < 4);
    return () => window.removeEventListener("hashchange", open);
  }, []);
  const body = BODY_FOCUS[r.moon.sign];
  return (
    <main className="main">
      <WordHero word={r.word} />

      {/* The quote, out of the box and matching the Word's feel (Kat, 2026-12-18). */}
      <QuoteHero r={r} />

      {/* Journal block: the contemplation sits with the writing box. */}
      <Reflection date={`${r.date}`} word={r.word} tags={tags} keys={keys} prompt={r.contemplation} tradition={r.tradition}
        onSaved={() => setRefresh((n) => n + 1)} evening={evening}>
        {evening ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 6, textAlign: "center" }}>
            <p className="label" style={{ fontSize: 10 }}>As the day closes</p>
            <p style={{ margin: 0, font: "italic 500 19px/1.4 var(--display)", color: "#c9b58a" }}>
              How did {r.word.charAt(0) + r.word.slice(1).toLowerCase()} show up for you today, and what will you carry into tomorrow?
            </p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 6, textAlign: "center" }}>
            <p className="label" style={{ fontSize: 10 }}>For contemplation</p>
            <p style={{ margin: 0, font: "italic 500 19px/1.4 var(--display)", color: "#c9b58a" }}>{r.contemplation}</p>
          </div>
        )}
      </Reflection>

      {/* Practice streak: the last two weeks as a constellation of the days you reflected. */}
      <StarStreak today={r.date} refreshKey={refresh} />

      {/* Practice */}
      <section className="card" aria-labelledby="ri-h">
        <p id="ri-h" className="label">Today’s practice</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
          <Tile label="Crystal" title={r.practice.crystal} why={r.practice.crystal_why} />
          <Tile label="Color" title={r.practice.color} why={r.practice.color_why} swatch={r.practice.color_hex} />
        </div>
        <Small label={r.practice.breath_title} text={r.practice.breath} />
        <Small label="Small act" text={r.practice.small_act} />
        {body && <Small label={`Body focus · Moon in ${r.moon.sign} · ${body.area}`} text={body.tend} />}
      </section>

      {/* Past reflections: the journal lives here now, folded away (Kat, 2026-12-18). */}
      <section id="past" aria-labelledby="past-h" style={{ display: "flex", flexDirection: "column", gap: 14, scrollMarginTop: 90 }}>
        <button type="button" onClick={() => setShowPast(!showPast)} aria-expanded={showPast} className="card"
          style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 52, padding: "0 18px", cursor: "pointer", textAlign: "left" }}>
          <span id="past-h" className="label" style={{ fontSize: 13 }}>Past reflections</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--gold)" strokeWidth="2" aria-hidden="true"
            style={{ transform: showPast ? "rotate(180deg)" : "none", transition: "transform .2s" }}><path d="M6 9l6 6 6-6" /></svg>
        </button>
        {showPast && <JournalEntries refreshKey={refresh} />}
      </section>
    </main>
  );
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

/** The day's quote, styled like the Word: label, large gold italic, ornament. */
function QuoteHero({ r }: { r: TodayReading }) {
  return (
    <figure aria-labelledby="q-h" style={{ margin: 0, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 12, padding: "8px 6px 4px" }}>
      <p id="q-h" className="label">Your quote</p>
      <blockquote style={{ margin: 0, maxWidth: 560, font: "italic 500 28px/1.3 var(--display)", color: "var(--gold-light)", textShadow: "0 0 24px rgba(226,182,92,.4)" }}>“{r.quote.text}”</blockquote>
      <figcaption style={{ font: "500 12px var(--body)", letterSpacing: ".1em", color: "#c9b58a" }}>
        {r.quote.author.toUpperCase()} · <cite style={{ fontStyle: "italic", letterSpacing: ".02em" }}>{r.quote.source}</cite>
      </figcaption>
      <svg width="140" height="12" viewBox="0 0 140 12" aria-hidden="true"><path d="M0 6h60M80 6h60" stroke="#e2b65c" strokeWidth="1" /><path d="M70 1l5 5-5 5-5-5z" fill="none" stroke="#e2b65c" /></svg>
    </figure>
  );
}
