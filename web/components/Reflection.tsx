"use client";

import { useEffect, useState } from "react";
import { loadJournal, saveEntry } from "@/lib/journal";

/** Energy check-in choices (Kat, 2026-12-18). */
export const MOODS = ["Calm", "Bright", "Tender", "Open", "Restless", "Heavy"];

/** Journal box on Reflect. One entry per day, saved to your login so it shows on every device.
 * Starts with an energy check-in. In the evening (from 6 PM) the box turns into an evening close,
 * saved beside the morning's words on the same day's entry. */
export function Reflection({ date, word, tags, keys, prompt, tradition, children, onSaved, evening = false }: {
  date: string; word: string; tags: string[]; keys: string[]; prompt: string; tradition: string;
  children?: React.ReactNode; onSaved?: () => void; evening?: boolean;
}) {
  const [text, setText] = useState("");
  const [eveningText, setEveningText] = useState("");
  const [mood, setMood] = useState("");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    loadJournal().then((all) => {
      if (cancelled) return;
      const e = all[date];
      setText(e?.text ?? "");
      setEveningText(e?.evening ?? "");
      setMood(e?.mood ?? "");
      setSaved(Boolean(e));
    }).catch(() => undefined);
    return () => { cancelled = true; };
  }, [date]);

  async function save() {
    setError("");
    try {
      await saveEntry({
        date, word, tags, keys, prompt: prompt.replace(/^Sit with this:\s*/, ""), tradition, text,
        ...(eveningText.trim() ? { evening: eveningText } : {}), ...(mood ? { mood } : {}),
        saved: new Date().toISOString(),
      });
      setSaved(true);
      onSaved?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  const value = evening ? eveningText : text;
  const setValue = evening ? setEveningText : setText;
  const canSave = Boolean(text.trim() || eveningText.trim() || mood);

  return (
    <section className="card" aria-labelledby="jo-h" style={{ gap: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
        <p id="jo-h" className="label">{evening ? "Evening close" : "Your reflection"}</p>
        <a href="#past" style={{ font: "500 12px var(--body)" }}>Past reflections</a>
      </div>

      {/* Energy check-in */}
      <div role="group" aria-labelledby="mood-h" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
        <p id="mood-h" style={{ margin: 0, font: "500 13px var(--body)", color: "var(--soft)" }}>How does your energy feel right now?</p>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 6 }}>
          {MOODS.map((m) => (
            <button key={m} type="button" className="chip" aria-pressed={mood === m}
              onClick={() => { setMood(mood === m ? "" : m); setSaved(false); }}>{m}</button>
          ))}
        </div>
      </div>

      {children}

      {evening && text.trim() && (
        <p style={{ margin: 0, font: "400 13px/1.5 var(--body)", color: "var(--muted)" }}>
          <span style={{ color: "var(--soft)" }}>This morning you wrote:</span> {text.length > 180 ? `${text.slice(0, 180)}…` : text}
        </p>
      )}
      <label style={{ display: "flex", flexDirection: "column", gap: 6, font: "400 12px var(--body)", color: "var(--muted)" }}>
        {evening ? "Close the day. It’s saved beside this morning’s words." : "Write what comes up. It’s saved with today’s Word and sky, and shows on every device you sign in on."}
        <textarea className="journal" rows={4} value={value} placeholder={children ? "Begin here…" : prompt.replace(/^Sit with this:\s*/, "")}
          onChange={(e) => { setValue(e.target.value); setSaved(false); }} />
      </label>
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <button type="button" className="btn-gold" onClick={save} disabled={!canSave}>{saved ? "Saved ✓" : "Save to journal"}</button>
        <span className="muted" style={{ font: "400 12px var(--body)" }}>Tagged: {[word, ...(mood ? [mood] : []), ...tags].join(" · ")}</span>
      </div>
      {error && <p role="alert" style={{ margin: 0, color: "#f0a0a0", font: "500 13px var(--body)" }}>Not saved: {error}</p>}
    </section>
  );
}
