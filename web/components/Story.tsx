"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getNarrator, narrate } from "@/lib/narrator";
import { glyph } from "@/lib/glyph";

/** The story's journey: Sun and Moon, then each planet from closest out, laid on a
 * gentle wave like a constellation. */
const JOURNEY = [["Sun", "☉"], ["Moon", "☽"], ["Mercury", "☿"], ["Venus", "♀"], ["Mars", "♂"],
  ["Jupiter", "♃"], ["Saturn", "♄"], ["Uranus", "♅"], ["Neptune", "♆"], ["Pluto", "♇"]];
const STOPS = JOURNEY.map(([name, g], i) => {
  const x = 8 + (i * 244) / (JOURNEY.length - 1);
  const y = 32 + 13 * Math.sin(i * 1.15 + 0.4);
  return { name, g, x, y, up: y >= 32 };
});
const PATH_D = STOPS.map((p, i) => {
  if (i === 0) return `M${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  const q = STOPS[i - 1]; const mx = (q.x + p.x) / 2;
  return `C${mx.toFixed(1)},${q.y.toFixed(1)} ${mx.toFixed(1)},${p.y.toFixed(1)} ${p.x.toFixed(1)},${p.y.toFixed(1)}`;
}).join(" ");

export function Story({ text, title = "The story of today", listenText = "Listen to today’s astrology weather", intro, collapsible = false, lead, heading, label }: {
  text: string; title?: string; listenText?: string; intro?: string; collapsible?: boolean; lead?: React.ReactNode; heading?: string; label?: string;
}) {
  // On Today the written story stays folded away until asked for (Kat, 2026-12-18).
  const [showText, setShowText] = useState(!collapsible);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [supported, setSupported] = useState(true);
  const [narrator, setNarrator] = useState("Selene");
  const utter = useRef<SpeechSynthesisUtterance | null>(null);
  // Listening reads the summary first, then the story, as one piece.
  const spoken = intro ? `${intro}\n\n${text}` : text;
  const minutes = Math.max(1, Math.round(spoken.split(/\s+/).length / 130));

  useEffect(() => {
    setSupported(typeof window !== "undefined" && "speechSynthesis" in window);
    setNarrator(getNarrator().name);
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    // New story text: stop anything still playing.
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setPlaying(false);
    setProgress(0);
  }, [spoken]);

  function toggle() {
    const synth = window.speechSynthesis;
    if (playing) {
      synth.pause();
      setPlaying(false);
      return;
    }
    if (synth.paused && utter.current) {
      synth.resume();
      setPlaying(true);
      return;
    }
    synth.cancel();
    const u = narrate(spoken);
    u.onboundary = (e) => setProgress(Math.min(1, e.charIndex / spoken.length));
    u.onend = () => {
      setPlaying(false);
      setProgress(0);
      utter.current = null;
    };
    utter.current = u;
    synth.speak(u);
    setPlaying(true);
  }

  return (
    <section className="card story-card" {...(title ? { "aria-labelledby": "s-h" } : { "aria-label": label ?? "The story of today" })}>
      {title && (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <p id="s-h" className="label">{title}</p>
      </div>
      )}
      {/* Heading that mirrors the Moon card's: display title, gold caps line (Kat, 2026-12-18). */}
      {/* Just the track length, in soft white (Kat, 2026-12-18). */}
      {heading !== undefined && (
        <p style={{ margin: 0, textAlign: "center", font: "500 11px var(--body)", letterSpacing: ".18em", textTransform: "uppercase", color: "var(--soft)" }}>
          {minutes} min listen
        </p>
      )}
      {lead}
      {/* Celestial player (Kat, 2026-12-18): a compact orb beside a star path of the
          day's planets, in the order the story visits them. The path draws in gold
          and each planet lights up as the narration reaches it. */}
      <div className="player-row" style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <button type="button" onClick={toggle} disabled={!supported} className={playing ? "halo playing" : "halo"}
          aria-label={playing ? "Pause the story" : "Listen to the story"} style={{ cursor: supported ? "pointer" : "not-allowed" }}>
          {playing ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="3.5" height="14" rx="1" /><rect x="14" y="5" width="3.5" height="14" rx="1" /></svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ marginLeft: 3, filter: "drop-shadow(0 0 4px rgba(243,212,143,.8))" }}><path d="M8 5.5v13l11-6.5z" /></svg>
          )}
        </button>
        <svg aria-hidden="true" className="star-path" viewBox="0 0 260 64" style={{ flex: 1, minWidth: 0, width: "100%", height: "auto", maxHeight: 110, overflow: "visible" }}>
          <path d={PATH_D} fill="none" stroke="rgba(159,176,191,.28)" strokeWidth="1" strokeDasharray="2 3" />
          <path d={PATH_D} fill="none" stroke="#e2b65c" strokeWidth="1.4" pathLength={1}
            strokeDasharray={`${progress} 1`} style={{ filter: "drop-shadow(0 0 4px rgba(226,182,92,.8))", transition: "stroke-dasharray .4s linear" }} />
          {STOPS.map((st, i) => {
            const at = i / (STOPS.length - 1);
            const lit = progress > 0 && progress >= at - 0.001;
            const now = playing && lit && (i === STOPS.length - 1 || progress < (i + 1) / (STOPS.length - 1));
            return (
              <g key={st.name}>
                <circle cx={st.x} cy={st.y} r={now ? 4 : i < 2 ? 3.2 : 2.4} className={now ? "star-now" : undefined}
                  fill={lit ? "#f3d48f" : "rgba(217,223,230,.55)"}
                  style={{ filter: lit ? "drop-shadow(0 0 5px rgba(243,212,143,.9))" : "none", transition: "fill .3s" }} />
                <text x={st.x} y={st.up ? st.y - 9 : st.y + 17} textAnchor="middle"
                  style={{ font: "12px serif", fill: lit ? "#f3d48f" : "rgba(159,176,191,.75)", transition: "fill .3s" }}>{glyph(st.g)}</text>
              </g>
            );
          })}
        </svg>
      </div>
      {!supported && <span style={{ font: "600 13px var(--body)", color: "var(--cream)", textAlign: "center" }}>Listening isn’t available in this browser</span>}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "4px 12px" }}>
        <span className="muted" style={{ font: "400 12px var(--body)" }}>{heading !== undefined ? <Link href="/settings#narrator">Change voice</Link> : <>{minutes} min · {narrator} · <Link href="/settings#narrator">voice</Link></>}</span>
      {collapsible && (
        <button type="button" onClick={() => setShowText(!showText)} aria-expanded={showText} aria-controls="story-text"
          style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", padding: "2px 8px",
            font: "500 13px var(--body)", color: "var(--gold)", cursor: "pointer" }}>
          {showText ? "Veil the story" : "Unveil the story"}
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"
            style={{ transform: showText ? "rotate(180deg)" : "none", transition: "transform .2s" }}><path d="M6 9l6 6 6-6" /></svg>
        </button>
      )}
      </div>
      {/* One story: the day's summary flows straight into the weather report. */}
      {showText && <p id="story-text" style={{ margin: 0, font: "400 15px/1.7 var(--body)", whiteSpace: "pre-line" }}>{spoken}</p>}
    </section>
  );
}
