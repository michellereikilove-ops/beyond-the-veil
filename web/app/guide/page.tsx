"use client";

import { useEffect, useState } from "react";
import { EngineError, Loading, Shell } from "@/components/Shell";
import { api } from "@/lib/api";
import { glyph } from "@/lib/glyph";
import type { GuideEntry, GuideResponse } from "@/lib/types";
import { useTradition } from "@/lib/useTradition";

type Section = "planets" | "houses";

export default function GuidePage() {
  const [tradition, setTradition] = useTradition();
  const [section, setSection] = useState<Section>("planets");
  const [open, setOpen] = useState<string>("sun");
  const [data, setData] = useState<GuideResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    api<GuideResponse>(`/guide?tradition=${tradition}`)
      .then((d) => !cancelled && setData(d))
      .catch((e) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, [tradition]);

  const ready = data && data.tradition === tradition ? data : null;
  const vedic = tradition === "vedic";
  const pick = (s: Section) => { setSection(s); setOpen(s === "planets" ? "sun" : "h1"); };

  return (
    <Shell kicker="Reference" title="Guide" tradition={tradition} onTradition={setTradition}>
      <main className="main" style={{ gap: 16 }}>
        <p style={{ margin: 0, font: "400 14px/1.6 var(--body)", color: "#c3ccd5" }}>
          What each planet and house means, in general and in your chart. Tap any entry to read more.
        </p>
        <div role="group" aria-label="Guide section" className="toggle" style={{ alignSelf: "flex-start" }}>
          <button type="button" aria-pressed={section === "planets"} onClick={() => pick("planets")} style={{ minHeight: 38, padding: "0 20px", fontSize: 13 }}>Planets</button>
          <button type="button" aria-pressed={section === "houses"} onClick={() => pick("houses")} style={{ minHeight: 38, padding: "0 20px", fontSize: 13 }}>Houses</button>
        </div>
        {error ? <EngineError error={error} /> : !ready ? <Loading text="Opening the guide…" /> : (
          <>
            {ready.note && <p className="muted" style={{ margin: 0, font: "400 12px var(--body)" }}>{ready.note}</p>}
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {(section === "planets" ? ready.planets : ready.houses).map((e) => (
                <Entry key={e.id} e={e} vedic={vedic} open={open === e.id} toggle={() => setOpen(open === e.id ? "" : e.id)} />
              ))}
            </div>
            <p className="muted" style={{ margin: 0, textAlign: "center", font: "400 12px var(--body)" }}>
              {vedic ? "Sidereal · Lahiri ayanamsa · Whole sign houses" : "Tropical · Placidus houses"}
            </p>
          </>
        )}
      </main>
    </Shell>
  );
}

function Entry({ e, vedic, open, toggle }: { e: GuideEntry; vedic: boolean; open: boolean; toggle: () => void }) {
  const panel = `guide-${e.id}`;
  const isHouse = e.id.startsWith("h");
  return (
    <article className="card" style={{ padding: 0, gap: 0, overflow: "hidden", opacity: e.in_chart === false ? 0.75 : 1 }}>
      <h2 style={{ margin: 0 }}>
        <button type="button" onClick={toggle} aria-expanded={open} aria-controls={panel}
          style={{ width: "100%", display: "grid", gridTemplateColumns: "44px minmax(0, 1fr) 20px", alignItems: "center", gap: 12, minHeight: 64,
            padding: "10px 16px", border: 0, background: "transparent", cursor: "pointer", textAlign: "left", color: "var(--cream)" }}>
          <span aria-hidden="true" style={{ width: 40, height: 40, borderRadius: "50%", border: "1px solid rgba(226,182,92,.5)", display: "flex", alignItems: "center",
            justifyContent: "center", font: `600 ${isHouse ? 17 : 18}px/1 var(--display)`, color: "var(--gold-light)" }}>{isHouse ? e.g : glyph(e.g)}</span>
          <span style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
            <span style={{ font: "600 15px var(--body)" }}>{e.name}</span>
            <span style={{ font: "400 12px/1.4 var(--body)", color: "var(--muted)" }}>{vedic ? e.vedic : e.keys}</span>
          </span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#e2b65c" strokeWidth="2" aria-hidden="true">
            <path d={open ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6"} />
          </svg>
        </button>
      </h2>
      {open && (
        <div id={panel} style={{ padding: "0 16px 18px", display: "flex", flexDirection: "column", gap: 12, borderTop: "1px solid rgba(226,182,92,.18)" }}>
          <p style={{ margin: 0, paddingTop: 14, font: "500 12px var(--body)", color: "#c9b58a" }}>{vedic ? e.keys : e.vedic}</p>
          <p style={{ margin: 0, font: "500 12px var(--body)", color: "var(--muted)" }}>{e.rules}</p>
          <p style={{ margin: 0, font: "400 14px/1.65 var(--body)", color: "var(--text)" }}>{e.body}</p>
          <div style={{ padding: "12px 14px", borderRadius: 12, background: "rgba(226,182,92,.1)", border: "1px solid rgba(226,182,92,.3)" }}>
            <p className="label" style={{ marginBottom: 4 }}>In your chart</p>
            <p style={{ margin: 0, font: "400 13px/1.5 var(--body)", color: "var(--cream)" }}>{e.yours}</p>
          </div>
        </div>
      )}
    </article>
  );
}
