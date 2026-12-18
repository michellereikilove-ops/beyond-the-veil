"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getNarrator, narrate } from "@/lib/narrator";

export function Story({ text, title = "The story of today", listenText = "Listen to today’s astrology weather", intro }: {
  text: string; title?: string; listenText?: string; intro?: string;
}) {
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
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        {title ? <p id="s-h" className="label">{title}</p> : <span />}
        <span className="muted" style={{ font: "500 12px var(--body)" }}>{minutes} min listen</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <button type="button" onClick={toggle} disabled={!supported}
          aria-label={playing ? "Pause the story" : "Listen to the story"}
          style={{ flex: "none", width: 56, height: 56, borderRadius: "50%", border: "1px solid #f3d48f", background: "#e2b65c",
            color: "#0a1424", cursor: supported ? "pointer" : "not-allowed", display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: "0 0 22px rgba(226,182,92,.45)" }}>
          {playing ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" /></svg>
          )}
        </button>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
          {(listenText || !supported) && (
            <span style={{ font: "600 14px var(--body)", color: "var(--cream)" }}>
              {!supported ? "Listening isn’t available in this browser" : playing ? "Playing…" : listenText}
            </span>
          )}
          <div style={{ height: 4, borderRadius: 2, background: "rgba(159,176,191,.25)" }}>
            <div style={{ height: 4, borderRadius: 2, width: `${Math.round(progress * 100)}%`, background: "#e2b65c" }} />
          </div>
          <span className="muted" style={{ font: "400 12px var(--body)" }}>Read by {narrator} · <Link href="/settings#narrator">change voice</Link></span>
        </div>
      </div>
      {/* One story: the day's summary flows straight into the weather report. */}
      <p style={{ margin: 0, font: "400 15px/1.7 var(--body)", whiteSpace: "pre-line" }}>{spoken}</p>
    </section>
  );
}
