"use client";

import { useEffect, useState } from "react";
import { EngineError, Loading, Shell } from "@/components/Shell";
import { Reflection } from "@/components/Reflection";
import { WordHero } from "@/components/WordHero";
import { api } from "@/lib/api";
import { journalTags } from "@/lib/journalTags";
import type { TodayReading } from "@/lib/types";
import { useTradition } from "@/lib/useTradition";

/** Reflect: the day's Word, Quote, contemplation, practice and journal box. */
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
  return (
    <main className="main">
      <WordHero word={r.word} />

      {/* One journal block: the quote and the contemplation sit with the writing box (Kat, 2026-12-18). */}
      <Reflection date={`${r.date}`} word={r.word} tags={tags} keys={keys} prompt={r.contemplation} tradition={r.tradition}>
        <figure style={{ margin: "4px 0 0", display: "flex", flexDirection: "column", gap: 8, textAlign: "center" }}>
          <blockquote style={{ margin: 0, font: "italic 500 22px/1.3 var(--display)", color: "var(--cream)" }}>“{r.quote.text}”</blockquote>
          <figcaption style={{ font: "500 12px var(--body)", letterSpacing: ".06em", color: "#c9b58a" }}>
            {r.quote.author.toUpperCase()} · <cite style={{ fontStyle: "italic" }}>{r.quote.source}</cite>
          </figcaption>
        </figure>
        <div aria-hidden="true" style={{ width: 48, height: 1, margin: "4px auto", background: "rgba(226,182,92,.45)" }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 6, textAlign: "center" }}>
          <p className="label" style={{ fontSize: 10 }}>For contemplation</p>
          <p style={{ margin: 0, font: "italic 500 19px/1.4 var(--display)", color: "#c9b58a" }}>{r.contemplation}</p>
        </div>
      </Reflection>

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
