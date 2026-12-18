"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ChartKey } from "./ChartKey";
import { Fold } from "./Fold";
import { PersonForm } from "./PersonForm";
import { houseOf, NorthIndianChart, ROSE, WesternWheel } from "./SkyWheel";
import { Loading } from "./Shell";
import { Story } from "./Story";
import { api } from "@/lib/api";
import { glyph } from "@/lib/glyph";
import type { Person, SynastryReading, Tradition } from "@/lib/types";

/**
 * Synastry, folded into the bottom of the Chart page (Kat, 2026-12-18): a quiet invitation to
 * add a person; once someone is chosen, your two charts open together right here, with what
 * links you in folds beneath. Follows the tradition chosen in the natal chart card above.
 */
export function Synastry({ tradition }: { tradition: Tradition }) {
  return <Suspense fallback={null}><Inner tradition={tradition} /></Suspense>;
}

function Inner({ tradition }: { tradition: Tradition }) {
  const router = useRouter();
  const params = useSearchParams();
  const [people, setPeople] = useState<Person[] | null>(null);
  const [chosen, setChosen] = useState<string | null>(params.get("person"));
  const [adding, setAdding] = useState(params.get("add") === "1");
  const [reading, setReading] = useState<SynastryReading | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    api<{ people: Person[] }>("/people").then((d) => setPeople(d.people)).catch((e) => setError(e.message));
  }, []);

  // Old Synastry links (?person=, ?add=1) land at the bottom of the page.
  useEffect(() => {
    if (people && (params.get("person") || params.get("add") || window.location.hash === "#synastry")) {
      document.getElementById("synastry")?.scrollIntoView({ behavior: "smooth" });
    }
  }, [people]); // eslint-disable-line react-hooks/exhaustive-deps

  const selected = people?.find((p) => p.id === chosen) ?? null;

  useEffect(() => {
    if (!selected) { setReading(null); return; }
    let cancelled = false;
    setReading(null);
    setConfirming(false);
    api<SynastryReading>(`/synastry?person=${encodeURIComponent(selected.id)}&tradition=${tradition}`)
      .then((d) => !cancelled && setReading(d))
      .catch((e) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, [selected?.id, tradition]); // eslint-disable-line react-hooks/exhaustive-deps

  function choose(id: string | null) {
    setChosen(id);
    setAdding(false);
    router.replace(id ? `/chart?person=${encodeURIComponent(id)}` : "/chart", { scroll: false });
  }

  async function remove(p: Person) {
    await api(`/people/${encodeURIComponent(p.id)}`, { method: "DELETE" });
    setPeople((people ?? []).filter((x) => x.id !== p.id));
    choose(null);
  }

  const r = reading && selected && reading.person.id === selected.id && reading.tradition === tradition ? reading : null;
  const vedic = tradition === "vedic";

  return (
    <section id="synastry" aria-labelledby="syn-h" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18, paddingTop: 22, scrollMarginTop: 90 }}>
      <h2 id="syn-h" className="rf-title">Synastry</h2>
      {error && <p role="alert" className="muted" style={{ margin: 0, textAlign: "center" }}>{error}</p>}

      {people && people.length === 0 && !adding && (
        <p style={{ margin: 0, maxWidth: 360, textAlign: "center", font: "italic 400 19px/1.45 var(--display)", color: "var(--soft)" }}>
          See how your chart meets someone else’s.
        </p>
      )}

      {people && (
        <div role="list" aria-label="People" style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8 }}>
          {people.map((p) => {
            const on = p.id === selected?.id;
            return (
              <button role="listitem" type="button" key={p.id} onClick={() => choose(on ? null : p.id)} aria-pressed={on} className="person-chip">
                {p.name} <span className="person-rel">· {p.relationship}</span>
              </button>
            );
          })}
          {!adding && (
            <button type="button" className="btn-gold" onClick={() => { setAdding(true); setChosen(null); }}>
              <Star /> Add a person
            </button>
          )}
        </div>
      )}

      {adding && (
        <PersonForm onSaved={(p) => { setPeople([...(people ?? []), p]); choose(p.id); }} onCancel={() => setAdding(false)} />
      )}

      {selected && !r && <Loading text="Laying your charts together…" />}
      {selected && r && <Pair r={r} vedic={vedic} />}

      {selected && r && (
        <button type="button" onClick={() => (confirming ? remove(selected) : setConfirming(true))} className="link-btn"
          style={{ color: confirming ? "var(--tension)" : "var(--muted)", textDecoration: "none" }}>
          {confirming ? `Tap again to remove ${selected.name}` : `Remove ${selected.name}`}
        </button>
      )}
    </section>
  );
}

function Star() {
  return <svg width="11" height="11" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0l2.2 9.8L24 12l-9.8 2.2L12 24l-2.2-9.8L0 12l9.8-2.2z" fill="currentColor" /></svg>;
}

function Pair({ r, vedic }: { r: SynastryReading; vedic: boolean }) {
  const name = r.person.name;
  const [openLinks, setOpenLinks] = useState(false);
  const [openHouses, setOpenHouses] = useState(false);
  const [openKoota, setOpenKoota] = useState(false);
  return (
    <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 26 }}>
      {/* Your two charts together, right under your own. */}
      <section className="card" aria-label={`Your chart and ${name}’s together`}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, textAlign: "center" }}>
          <p className="label" style={{ fontSize: 11 }}>You &amp; {name}</p>
          <p className="reveal" key={r.word} style={{ margin: 0, font: "600 38px/1 var(--display)", letterSpacing: ".1em", color: "var(--gold-light)", textShadow: "0 0 22px rgba(226,182,92,.45)", overflowWrap: "anywhere" }}>{r.word}</p>
        </div>
        {vedic ? (
          <NorthIndianChart
            natal={r.mine.planets.map((p) => ({ key: p.key, g: p.glyph, house: p.house }))}
            overlay={r.theirs.planets.map((p) => ({ key: p.key, g: p.glyph, house: houseOf(p.lon, r.mine.cusps) }))}
            overlayColor={ROSE}
            label={`Your Vedic chart with ${name}'s planets in rose.`} />
        ) : (
          <WesternWheel
            natal={{ asc: r.mine.ascendant.lon, mc: r.mine.midheaven.lon, cusps: r.mine.cusps, planets: r.mine.planets.map((p) => ({ key: p.key, g: p.glyph, lon: p.lon })) }}
            outer={r.theirs.planets.map((p) => ({ key: p.key, g: p.glyph, lon: p.lon }))}
            outerColor={ROSE}
            lines={r.aspects.map((a) => ({ key: a.title, from: a.their_lon, to: a.my_lon, col: a.col }))}
            label={`Your chart with ${name}'s planets around it.`} />
        )}
        <ChartKey vedic={vedic} outer={{ label: `${name}’s planets`, color: ROSE, colorName: "rose" }} />
        {r.their_time_unknown && <p className="muted" style={{ margin: 0, font: "400 12px/1.5 var(--body)" }}>{name}’s birth time is unknown, so their Moon is approximate and their Ascendant is left out.</p>}
      </section>

      <Story text={r.story} intro={r.connection} title="" listenText="" heading="" collapsible label={`Your story with ${name}`}
        lead={<p style={{ margin: 0, font: "italic 400 18px/1.45 var(--display)", color: "var(--soft)", textAlign: "center" }}>{r.connection.split(/(?<=\.)\s/)[0]}</p>} />

      <Fold id="sl-h" title="Connections" count={r.aspects.length} open={openLinks} setOpen={setOpenLinks}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 14, font: "400 12px var(--body)", color: "var(--muted)" }}>
            <span><span style={{ color: "#6cc4c0" }}>●</span> Flow</span><span><span style={{ color: "#e2b65c" }}>●</span> Fusion</span><span><span style={{ color: "#e08a5c" }}>●</span> Tension</span>
          </div>
          {r.aspects.map((a) => (
            <article key={a.title} className="card" style={{ padding: "14px 16px", gap: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
                <h3 style={{ margin: 0, font: "600 14px/1.35 var(--body)", color: "var(--cream)" }}>{a.title}</h3>
                <span aria-hidden="true" style={{ flex: "none", font: "16px serif", color: a.col }}>{glyph(a.glyph)}</span>
              </div>
              <p style={{ margin: 0, font: "400 13px/1.5 var(--body)", color: "#c3ccd5" }}>{a.note}</p>
              <span style={{ font: "600 11px var(--body)", letterSpacing: ".08em", textTransform: "uppercase", color: a.col }}>{a.kind}</span>
            </article>
          ))}
        </div>
      </Fold>

      <Fold id="sh-h" title={`${name}’s planets in your houses`} open={openHouses} setOpen={setOpenHouses}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          {r.overlays.map((o) => (
            <div key={o.key} style={{ display: "grid", gridTemplateColumns: "28px minmax(0, 1fr) auto", alignItems: "center", gap: 10, padding: "12px 0", borderBottom: "1px solid rgba(226,182,92,.14)" }}>
              <span aria-hidden="true" style={{ font: "19px/1 serif", color: ROSE, textAlign: "center" }}>{glyph(o.g)}</span>
              <div style={{ minWidth: 0 }}><div style={{ font: "600 15px var(--body)", color: "var(--cream)" }}>{o.name}</div><div style={{ font: "400 13px/1.45 var(--body)", color: "var(--soft)" }}>{o.note}</div></div>
              <span style={{ font: "600 10px/1.3 var(--body)", letterSpacing: ".14em", textTransform: "uppercase", color: "#c9b58a", textAlign: "right" }}>{o.house}</span>
            </div>
          ))}
        </div>
      </Fold>

      {vedic && r.ashtakoota && (
        <Fold id="sk-h" title="Ashtakoota" count={undefined} open={openKoota} setOpen={setOpenKoota}>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <p style={{ margin: 0, textAlign: "center", font: "600 34px/1 var(--display)", color: "var(--gold-light)" }}>
              {r.ashtakoota.total} <span style={{ fontSize: 18, color: "#c9b58a" }}>/ {r.ashtakoota.max}</span>
            </p>
            <p className="muted" style={{ margin: 0, font: "400 12px/1.5 var(--body)", textAlign: "center" }}>
              Your Moon in {r.ashtakoota.moon_a.nakshatra} and {name}’s Moon in {r.ashtakoota.moon_b.nakshatra}. {r.ashtakoota.note}
            </p>
            {r.ashtakoota.kootas.map((k) => (
              <div key={k.name} style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 90px 44px", alignItems: "center", gap: 10 }}>
                <div style={{ minWidth: 0 }}><div style={{ font: "600 13px var(--body)", color: "var(--cream)" }}>{k.name}</div><div className="muted" style={{ font: "400 11px var(--body)" }}>{k.meaning}</div></div>
                <div style={{ height: 6, borderRadius: 3, background: "rgba(159,176,191,.2)" }}><div style={{ height: 6, borderRadius: 3, width: k.w, background: "#e2b65c" }} /></div>
                <span style={{ font: "600 12px var(--body)", color: "var(--gold-light)", textAlign: "right" }}>{k.score}/{k.max}</span>
              </div>
            ))}
          </div>
        </Fold>
      )}
    </div>
  );
}
