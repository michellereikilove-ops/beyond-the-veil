"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getNarrator, narrate } from "@/lib/narrator";

/** Fixed starlight wave: a soft swell that rises to the middle, with gentle variation. */
const WAVE = Array.from({ length: 40 }, (_, i) => {
  const swell = Math.sin((i / 39) * Math.PI);
  const ripple = 0.5 + 0.5 * Math.sin(i * 1.7) * Math.cos(i * 0.6);
  return Math.max(0.14, 0.18 + 0.82 * swell * (0.45 + 0.55 * ripple));
});

export function Story({ text, title = "The story of today", listenText = "Listen to today’s astrology weather", intro, collapsible = false }: {
  text: string; title?: string; listenText?: string; intro?: string; collapsible?: boolean;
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
    <section className="card" {...(title ? { "aria-labelledby": "s-h" } : { "aria-label": "The story of today" })}>
      {title && (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <p id="s-h" className="label">{title}</p>
        <span className="muted" style={{ font: "500 12px var(--body)" }}>{minutes} min listen</span>
      </div>
      )}
      {/* Celestial player (Kat, 2026-12-18): a glowing orb with a progress ring of
          stars, and a wave of starlight that fills in gold as the story is read. */}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, padding: "6px 0 2px" }}>
        <div style={{ position: "relative", width: 112, height: 112 }}>
          <svg aria-hidden="true" width="112" height="112" viewBox="0 0 112 112" style={{ position: "absolute", inset: 0 }}>
            <circle cx="56" cy="56" r="52" fill="none" stroke="rgba(159,176,191,.18)" strokeWidth="2" />
            {Array.from({ length: 12 }, (_, i) => {
              const t = (i / 12) * Math.PI * 2 - Math.PI / 2;
              const lit = i / 12 < progress;
              return <circle key={i} cx={56 + 52 * Math.cos(t)} cy={56 + 52 * Math.sin(t)} r={i % 3 === 0 ? 2.4 : 1.5}
                fill={lit ? "#f3d48f" : "rgba(159,176,191,.45)"} />;
            })}
            <circle cx="56" cy="56" r="52" fill="none" stroke="#e2b65c" strokeWidth="2.4" strokeLinecap="round"
              strokeDasharray={`${progress * 2 * Math.PI * 52} ${2 * Math.PI * 52}`} transform="rotate(-90 56 56)"
              style={{ filter: "drop-shadow(0 0 6px rgba(226,182,92,.7))", transition: "stroke-dasharray .4s linear" }} />
          </svg>
          <button type="button" onClick={toggle} disabled={!supported} className={playing ? "orb playing" : "orb"}
            aria-label={playing ? "Pause the story" : "Listen to the story"}
            style={{ position: "absolute", inset: 16, borderRadius: "50%", border: "1px solid #f3d48f",
              background: "radial-gradient(circle at 38% 32%, #f8e2a8 0%, #e2b65c 55%, #b8893a 100%)",
              color: "#0a1424", cursor: supported ? "pointer" : "not-allowed", display: "flex", alignItems: "center", justifyContent: "center",
              boxShadow: "0 0 28px rgba(226,182,92,.5), inset 0 -6px 14px rgba(120,80,20,.35)" }}>
            {playing ? (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
            ) : (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ marginLeft: 3 }}><path d="M7 4.5v15l13-7.5z" /></svg>
            )}
          </button>
        </div>
        <div aria-hidden="true" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 3, height: 34, width: "100%", maxWidth: 320 }}>
          {WAVE.map((h, i) => {
            const lit = (i + 0.5) / WAVE.length <= progress;
            return <span key={i} className={playing ? "wave-bar on" : "wave-bar"}
              style={{ width: 3, height: `${Math.round(h * 100)}%`, borderRadius: 2, animationDelay: `${(i % 7) * 0.11}s`,
                background: lit ? "#f3d48f" : "rgba(159,176,191,.35)", boxShadow: lit ? "0 0 6px rgba(243,212,143,.7)" : "none" }} />;
          })}
        </div>
        {(listenText || !supported) && (
          <span style={{ font: "600 14px var(--body)", color: "var(--cream)" }}>
            {!supported ? "Listening isn’t available in this browser" : playing ? "Playing…" : listenText}
          </span>
        )}
        <span className="muted" style={{ font: "400 12px var(--body)", textAlign: "center" }}>{!title && `${minutes} min listen · `}Read by {narrator} · <Link href="/settings#narrator">change voice</Link></span>
      </div>
      {/* One story: the day's summary flows straight into the weather report. */}
      {collapsible && (
        <button type="button" onClick={() => setShowText(!showText)} aria-expanded={showText} aria-controls="story-text"
          style={{ alignSelf: "center", display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", padding: "2px 8px",
            font: "500 13px var(--body)", color: "var(--gold)", cursor: "pointer" }}>
          {showText ? "Hide the story" : "Read the story"}
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"
            style={{ transform: showText ? "rotate(180deg)" : "none", transition: "transform .2s" }}><path d="M6 9l6 6 6-6" /></svg>
        </button>
      )}
      {showText && <p id="story-text" style={{ margin: 0, font: "400 15px/1.7 var(--body)", whiteSpace: "pre-line" }}>{spoken}</p>}
    </section>
  );
}
