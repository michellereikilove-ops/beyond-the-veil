"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { EngineError, Loading, Shell } from "@/components/Shell";
import { houseOf, NorthIndianChart, ROSE, WesternWheel } from "@/components/SkyWheel";
import { Story } from "@/components/Story";
import { api } from "@/lib/api";
import { glyph } from "@/lib/glyph";
import type { Person, SynastryReading } from "@/lib/types";
import { useTradition } from "@/lib/useTradition";

export default function SynastryPage() {
  return <Suspense fallback={null}><Synastry /></Suspense>;
}

function Synastry() {
  const router = useRouter();
  const params = useSearchParams();
  const [tradition, setTradition] = useTradition();
  const [people, setPeople] = useState<Person[] | null>(null);
  const [reading, setReading] = useState<SynastryReading | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    api<{ people: Person[] }>("/people").then((d) => setPeople(d.people)).catch((e) => setError(e.message));
  }, []);

  const selected = people?.find((p) => p.id === params.get("person")) ?? people?.[0] ?? null;

  useEffect(() => {
    if (!selected) return;
    let cancelled = false;
    setReading(null);
    setConfirming(false);
    api<SynastryReading>(`/synastry?person=${encodeURIComponent(selected.id)}&tradition=${tradition}`)
      .then((d) => !cancelled && setReading(d))
      .catch((e) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, [selected?.id, tradition]); // eslint-disable-line react-hooks/exhaustive-deps

  async function remove(p: Person) {
    await api(`/people/${encodeURIComponent(p.id)}`, { method: "DELETE" });
    const rest = (people ?? []).filter((x) => x.id !== p.id);
    setPeople(rest);
    router.replace(rest[0] ? `/synastry?person=${rest[0].id}` : "/synastry");
  }

  const r = reading && selected && reading.person.id === selected.id && reading.tradition === tradition ? reading : null;
  const vedic = tradition === "vedic";

  return (
    <Shell kicker="Synastry" title={selected ? `You & ${selected.name}` : "Your people"} tradition={tradition} onTradition={setTradition}
      shoot={r ? `${r.person.id}-${r.tradition}` : undefined}>
      {error ? <EngineError error={error} /> : people === null ? <Loading /> : (
        <main className="main" style={{ gap: 24 }}>
          <div role="list" aria-label="People" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {people.map((p) => {
              const on = p.id === selected?.id;
              return (
                <Link role="listitem" key={p.id} href={`/synastry?person=${p.id}`} aria-current={on ? "true" : undefined}
                  style={{ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 44, padding: "0 14px", borderRadius: 999, textDecoration: "none",
                    background: on ? ROSE : "transparent", border: on ? "0" : "1px solid rgba(234,167,189,.5)", color: on ? "#1a0f16" : "var(--cream)", font: `${on ? 600 : 500} 13px var(--body)` }}>
                  {p.name} <span style={{ fontWeight: 500, opacity: on ? 0.75 : 1, color: on ? undefined : "var(--muted)" }}>· {p.relationship}</span>
                </Link>
              );
            })}
            <Link href="/synastry/add" style={{ display: "inline-flex", alignItems: "center", minHeight: 44, padding: "0 14px", borderRadius: 999, border: "1px dashed #e2b65c", color: "#e2b65c", textDecoration: "none", font: "600 13px var(--body)" }}>+ Add person</Link>
          </div>

          {!selected && (
            <div className="card" style={{ textAlign: "center" }}>
              <p className="label">Add someone</p>
              <p style={{ margin: 0 }}>Add a partner, friend or family member with their birth date, time and place to see how your charts meet.</p>
            </div>
          )}

          {selected && (
            <p className="muted" style={{ margin: "-10px 0 0", font: "400 12px/1.5 var(--body)", display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
              <span>{selected.name} · {new Date(selected.birth.date + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} · {selected.birth.time_unknown ? "time unknown" : fmtTime(selected.birth.time)} · {selected.birth.place.replace(/, USA$/, "")}</span>
              <button type="button" onClick={() => (confirming ? remove(selected) : setConfirming(true))}
                style={{ minHeight: 32, padding: "0 10px", borderRadius: 999, border: "1px solid rgba(159,176,191,.4)", background: "transparent", color: confirming ? "#e08a5c" : "var(--muted)", cursor: "pointer", font: "500 12px var(--body)" }}>
                {confirming ? `Tap again to remove ${selected.name}` : "Remove"}
              </button>
            </p>
          )}

          {selected && !r && <Loading text="Comparing your charts…" />}
          {r && <PairView r={r} vedic={vedic} />}
        </main>
      )}
    </Shell>
  );
}

function fmtTime(t: string) {
  const [h, m] = t.split(":").map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

function PairView({ r, vedic }: { r: SynastryReading; vedic: boolean }) {
  const name = r.person.name;
  const theirPlanets = r.theirs.planets;
  return (
    <>
      <section aria-labelledby="sw-h" style={{ position: "relative", isolation: "isolate", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 8, padding: "60px 0 54px" }}>
        <svg aria-hidden="true" viewBox="0 0 300 300" style={{ position: "absolute", left: "50%", top: "50%", width: 250, height: 250, transform: "translate(-50%, -50%)", zIndex: -1, opacity: 0.5 }}>
          <g fill="none" stroke="#e2b65c"><circle cx="150" cy="150" r="140" strokeWidth=".6" /><circle cx="150" cy="150" r="118" strokeWidth=".5" strokeDasharray="1,4" /><circle cx="150" cy="150" r="92" strokeWidth=".6" /><polygon points="150,10 271,220 29,220" strokeWidth=".5" /><polygon points="150,290 29,80 271,80" strokeWidth=".5" /><circle cx="150" cy="150" r="46" strokeWidth=".5" /></g>
        </svg>
        <p id="sw-h" className="label">The word for you two</p>
        <p className="reveal" key={r.word} style={{ margin: 0, font: "600 54px/1 var(--display)", letterSpacing: ".06em", color: "var(--gold-light)", textShadow: "0 0 24px rgba(226,182,92,.45)", overflowWrap: "anywhere" }}>{r.word}</p>
      </section>

      <figure className="card" style={{ margin: 0, textAlign: "center", gap: 10 }}>
        <blockquote style={{ margin: 0, font: "italic 500 21px/1.35 var(--display)", color: "var(--cream)" }}>“{r.quote.text}”</blockquote>
        <figcaption style={{ font: "500 12px var(--body)", letterSpacing: ".06em", color: "#c9b58a" }}>{r.quote.author.toUpperCase()} · <cite style={{ fontStyle: "italic" }}>{r.quote.source}</cite></figcaption>
      </figure>

      <section aria-labelledby="sc-h" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <p id="sc-h" className="label">Your connection</p>
        <p style={{ margin: 0, font: "400 15px/1.65 var(--body)" }}>{r.connection}</p>
      </section>

      <section className="card" aria-labelledby="sy-h">
        <p id="sy-h" className="label">Your charts together</p>
        {vedic ? (
          <NorthIndianChart
            natal={r.mine.planets.map((p) => ({ key: p.key, g: p.glyph, house: p.house }))}
            overlay={theirPlanets.map((p) => ({ key: p.key, g: p.glyph, house: houseOf(p.lon, r.mine.cusps) }))}
            overlayColor={ROSE}
            label={`Your Vedic chart with ${name}'s planets in rose.`} />
        ) : (
          <WesternWheel
            natal={{ asc: r.mine.ascendant.lon, mc: r.mine.midheaven.lon, cusps: r.mine.cusps, planets: r.mine.planets.map((p) => ({ key: p.key, g: p.glyph, lon: p.lon })) }}
            outer={theirPlanets.map((p) => ({ key: p.key, g: p.glyph, lon: p.lon }))}
            outerColor={ROSE}
            lines={r.aspects.map((a) => ({ key: a.title, from: a.their_lon, to: a.my_lon, col: a.col }))}
            label={`Your chart with ${name}'s planets around it.`} />
        )}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 16px", font: "400 12px var(--body)", color: "var(--soft)" }}>
          <span><span aria-hidden="true" style={{ color: "#f3e3b8" }}>●</span> Your planets</span>
          <span><span aria-hidden="true" style={{ color: ROSE }}>●</span> {name}’s planets</span>
          {!vedic && <>
            <span><span aria-hidden="true" style={{ color: "#e2b65c" }}>━</span> Conjunction</span>
            <span><span aria-hidden="true" style={{ color: "#e08a5c" }}>━</span> Square, opposition</span>
            <span><span aria-hidden="true" style={{ color: "#6cc4c0" }}>━</span> Sextile, trine</span>
          </>}
        </div>
        {r.their_time_unknown && <p className="muted" style={{ margin: 0, font: "400 12px/1.5 var(--body)" }}>{name}’s birth time is unknown, so their Moon is approximate and their Ascendant is left out.</p>}
      </section>

      {vedic && r.ashtakoota && (
        <section className="card" aria-labelledby="ko-h" style={{ gap: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <p id="ko-h" className="label">Ashtakoota match</p>
            <span style={{ font: "600 28px/1 var(--display)", color: "var(--gold-light)" }}>{r.ashtakoota.total} <span style={{ fontSize: 16, color: "#c9b58a" }}>/ {r.ashtakoota.max}</span></span>
          </div>
          <p className="muted" style={{ margin: 0, font: "400 12px/1.5 var(--body)" }}>
            Your Moon in {r.ashtakoota.moon_a.nakshatra} and {name}’s Moon in {r.ashtakoota.moon_b.nakshatra}. Above 18 is considered a good match. {r.ashtakoota.note}
          </p>
          {r.ashtakoota.kootas.map((k) => (
            <div key={k.name} style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 90px 44px", alignItems: "center", gap: 10 }}>
              <div style={{ minWidth: 0 }}><div style={{ font: "600 13px var(--body)", color: "var(--cream)" }}>{k.name}</div><div className="muted" style={{ font: "400 11px var(--body)" }}>{k.meaning}</div></div>
              <div style={{ height: 6, borderRadius: 3, background: "rgba(159,176,191,.2)" }}><div style={{ height: 6, borderRadius: 3, width: k.w, background: "#e2b65c" }} /></div>
              <span style={{ font: "600 12px var(--body)", color: "var(--gold-light)", textAlign: "right" }}>{k.score}/{k.max}</span>
            </div>
          ))}
        </section>
      )}

      <Story text={r.story} title="Your story together" listenText="Listen to your story together" />

      <section aria-labelledby="sa-h" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <p id="sa-h" className="label">Key connections between you</p>
        {r.aspects.map((a) => (
          <article key={a.title} className="card" style={{ padding: "14px 16px", gap: 6 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
              <h3 style={{ margin: 0, font: "600 14px/1.35 var(--body)", color: "var(--cream)" }}>{a.title}</h3>
              <span aria-hidden="true" style={{ flex: "none", font: "15px serif", color: a.col }}>{glyph(a.glyph)}</span>
            </div>
            <p style={{ margin: 0, font: "400 13px/1.5 var(--body)", color: "#c3ccd5" }}>{a.note}</p>
            <span style={{ font: "600 10px var(--body)", letterSpacing: ".1em", textTransform: "uppercase", color: a.col }}>{a.kind}</span>
          </article>
        ))}
      </section>

      <section aria-labelledby="so-h" style={{ display: "flex", flexDirection: "column" }}>
        <p id="so-h" className="label" style={{ marginBottom: 6 }}>Their planets in your houses · {vedic ? "whole sign" : "Placidus"}</p>
        {r.overlays.map((o) => (
          <div key={o.key} style={{ display: "grid", gridTemplateColumns: "30px minmax(0, 1fr) auto", alignItems: "center", gap: 10, padding: "10px 0", borderBottom: "1px solid rgba(226,182,92,.14)" }}>
            <span aria-hidden="true" style={{ font: "18px/1 serif", color: ROSE, textAlign: "center" }}>{glyph(o.g)}</span>
            <div style={{ minWidth: 0 }}><div style={{ font: "600 14px var(--body)", color: "var(--cream)" }}>{o.name}</div><div className="muted" style={{ font: "400 12px/1.4 var(--body)" }}>{o.note}</div></div>
            <span style={{ font: "600 12px var(--body)", color: "#0a1424", background: "#c9b58a", borderRadius: 999, padding: "4px 9px", whiteSpace: "nowrap" }}>{o.house}</span>
          </div>
        ))}
      </section>

      {r.writer === "template" && (
        <p className="muted" style={{ margin: 0, font: "400 11px/1.5 var(--body)", textAlign: "center" }}>Reading written by the built-in template (add a Claude key for Claude-written readings)</p>
      )}
    </>
  );
}
