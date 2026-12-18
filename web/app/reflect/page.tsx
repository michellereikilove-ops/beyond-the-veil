"use client";

import { useEffect, useState } from "react";
import { EngineError, Loading, Shell } from "@/components/Shell";
import { JournalEntries } from "@/components/JournalEntries";
import { SkyCard } from "@/components/SkyCard";
import { markShared } from "@/lib/journal";
import type { SkyCardData } from "@/lib/skyCard";
import { StarStreak } from "@/components/StarStreak";
import { Reflection } from "@/components/Reflection";
import { WordHero } from "@/components/WordHero";
import { api } from "@/lib/api";
import { journalTags } from "@/lib/journalTags";
import type { TodayReading } from "@/lib/types";
import { useTradition } from "@/lib/useTradition";

/** Reflect, kept minimal (Kat, 2026-12-18): Word, Quote, journal box, past reflections, constellation.
 * No section titles (Kat: they felt heavy and redundant); sections part by space. */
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
  const prompt = evening
    ? `How did ${r.word.charAt(0) + r.word.slice(1).toLowerCase()} show up for you today, and what will you carry into tomorrow?`
    : r.contemplation.replace(/^Sit with this:\s*(.)/, (_, c: string) => c.toUpperCase());
  return (
    <main className="main reflect">
      <WordHero word={r.word} />

      {/* The quote, out of the box and matching the Word's feel (Kat, 2026-12-18). */}
      <QuoteHero r={r} />

      {/* Journal block: the contemplation sits with the writing box. */}
      <Reflection date={`${r.date}`} word={r.word} tags={tags} keys={keys} prompt={r.contemplation} tradition={r.tradition}
        onSaved={() => setRefresh((n) => n + 1)} evening={evening}>
        <p style={{ margin: 0, textAlign: "center", font: "italic 500 19px/1.4 var(--display)", color: "#c9b58a" }}>{prompt}</p>
      </Reflection>

      {/* Past reflections: the journal lives here, folded away (Kat, 2026-12-18). */}
      <section id="past" aria-labelledby="past-h" style={{ display: "flex", flexDirection: "column", gap: 14, scrollMarginTop: 90 }}>
        <button type="button" onClick={() => setShowPast(!showPast)} aria-expanded={showPast} className="rf-title rf-fold">
          <span id="past-h">Past reflections</span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--gold)" strokeWidth="2.4" aria-hidden="true"
            style={{ transform: showPast ? "rotate(180deg)" : "none", transition: "transform .2s" }}><path d="M6 9l6 6 6-6" /></svg>
        </button>
        {showPast && <JournalEntries refreshKey={refresh} />}
      </section>

      {/* Practice streak, last: the last two weeks as a constellation of the days you reflected. */}
      <StarStreak today={r.date} refreshKey={refresh} />

      {/* Today's sky card, folded in from its own tab (Kat, 2026-12-18). Sharing it lights today's star. */}
      <SkySection r={r} tags={tags} keys={keys} onShared={() => setRefresh((n) => n + 1)} />
    </main>
  );
}

function SkySection({ r, tags, keys, onShared }: { r: TodayReading; tags: string[]; keys: string[]; onShared: () => void }) {
  const [open, setOpen] = useState(false);
  const [card, setCard] = useState<SkyCardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (window.location.hash === "#sky") setOpen(true);
  }, []);
  useEffect(() => {
    if (!open || card) return;
    api<SkyCardData>(`/sky-card?${new URLSearchParams({ tradition: r.tradition, date: r.date })}`)
      .then(setCard).catch((e) => setError(e.message));
  }, [open, card, r.tradition, r.date]);
  const shared = () => {
    markShared({ date: r.date, word: r.word, tags, keys, tradition: r.tradition }).then(onShared).catch(() => undefined);
  };
  return (
    <section id="sky" aria-label="Today's sky card" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22, scrollMarginTop: 90 }}>
      <button type="button" className="btn-save btn-save-quiet" aria-expanded={open} onClick={() => setOpen(!open)}>
        <svg width="12" height="12" viewBox="-6 -6 12 12" aria-hidden="true"><path d="M0,-6 L1.6,-1.6 6,0 1.6,1.6 0,6 -1.6,1.6 -6,0 -1.6,-1.6Z" fill="currentColor" /></svg>
        {open ? "Close today’s sky" : "Share today’s sky"}
      </button>
      {open && (error ? <p className="muted" style={{ margin: 0 }}>Couldn’t draw the sky card: {error}</p>
        : !card ? <p className="muted" style={{ margin: 0 }}>Drawing today’s sky…</p>
        : <SkyCard d={card} onShared={shared} />)}
    </section>
  );
}

/** The day's quote, styled like the Word: label, large gold italic, ornament. */
function QuoteHero({ r }: { r: TodayReading }) {
  return (
    <figure aria-labelledby="q-h" style={{ margin: 0, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 14, padding: "0 6px" }}>
      <p id="q-h" className="sr-only">Your quote</p>
      <blockquote style={{ margin: 0, maxWidth: 560, font: "italic 500 28px/1.3 var(--display)", color: "var(--gold-light)", textShadow: "0 0 24px rgba(226,182,92,.4)" }}>“{r.quote.text}”</blockquote>
      <figcaption style={{ font: "500 12px var(--body)", letterSpacing: ".1em", color: "#c9b58a" }}>
        {r.quote.author.toUpperCase()} · <cite style={{ fontStyle: "italic", letterSpacing: ".02em" }}>{r.quote.source}</cite>
      </figcaption>
    </figure>
  );
}
