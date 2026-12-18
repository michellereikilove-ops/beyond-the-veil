"use client";

import { useEffect, useState } from "react";
import { loadJournal, saveEntry } from "@/lib/journal";

/** Journal box on Reflect. One entry per day, saved to your login so it shows on every device. */
export function Reflection({ date, word, tags, keys, prompt, tradition, children, onSaved }: {
  date: string; word: string; tags: string[]; keys: string[]; prompt: string; tradition: string; children?: React.ReactNode; onSaved?: () => void;
}) {
  const [text, setText] = useState("");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    loadJournal().then((all) => {
      if (cancelled) return;
      const e = all[date];
      setText(e?.text ?? "");
      setSaved(Boolean(e));
    }).catch(() => undefined);
    return () => { cancelled = true; };
  }, [date]);

  async function save() {
    setError("");
    try {
      await saveEntry({ date, word, tags, keys, prompt: prompt.replace(/^Sit with this:\s*/, ""), tradition, text, saved: new Date().toISOString() });
      setSaved(true);
      onSaved?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <section className="card" aria-labelledby="jo-h" style={{ gap: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
        <p id="jo-h" className="label">Your reflection</p>
        <a href="#past" style={{ font: "500 12px var(--body)" }}>Past reflections</a>
      </div>
      {children}
      <label style={{ display: "flex", flexDirection: "column", gap: 6, font: "400 12px var(--body)", color: "var(--muted)" }}>
        Write what comes up. It’s saved with today’s Word and sky, and shows on every device you sign in on.
        <textarea className="journal" rows={4} value={text} placeholder={children ? "Begin here…" : prompt.replace(/^Sit with this:\s*/, "")}
          onChange={(e) => { setText(e.target.value); setSaved(false); }} />
      </label>
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <button type="button" className="btn-gold" onClick={save} disabled={!text.trim()}>{saved ? "Saved ✓" : "Save to journal"}</button>
        <span className="muted" style={{ font: "400 12px var(--body)" }}>Tagged: {[word, ...tags].join(" · ")}</span>
      </div>
      {error && <p role="alert" style={{ margin: 0, color: "#f0a0a0", font: "500 13px var(--body)" }}>Not saved: {error}</p>}
    </section>
  );
}
