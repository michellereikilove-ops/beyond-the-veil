"use client";

import { useEffect, useState } from "react";
import { loadJournal, saveEntry } from "@/lib/journal";

/** Energy check-in (Kat, 2026-12-18): eight energies in the four elements, a flowing and a
 * stirred expression of each, with the elements' chart colors and a short note for each. */
export const ELEMENTS: { name: string; color: string; tri: string; moods: { name: string; note: string }[] }[] = [
  { name: "Fire", color: "#e08a5c", tri: "M7 1L13 12H1z", moods: [
    { name: "Radiant", note: "Your fire is lit. Let it warm, not burn." },
    { name: "Restless", note: "Fire with nowhere to go. Give it one clear task." }] },
  { name: "Earth", color: "#8fb36b", tri: "M1 2H13L7 13z M3.2 6H10.8", moods: [
    { name: "Grounded", note: "Steady ground. A good day to build." },
    { name: "Heavy", note: "Earth is asking for rest. Slow is allowed." }] },
  { name: "Air", color: "#8fb4d6", tri: "M7 1L13 12H1z M3.2 8H10.8", moods: [
    { name: "Clear", note: "Your mind is open sky. Name what you see." },
    { name: "Scattered", note: "Many winds at once. Choose one thread." }] },
  { name: "Water", color: "#6cc4c0", tri: "M1 2H13L7 13z", moods: [
    { name: "Flowing", note: "Feelings move freely. Follow the current." },
    { name: "Tender", note: "Your waters run deep. Be gentle with yourself." }] },
];
const MOOD_INFO = Object.fromEntries(ELEMENTS.flatMap((el) => el.moods.map((m) => [m.name, { ...m, color: el.color, element: el.name }])));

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
      // Keep a sky-card share made since this box loaded.
      const prev = (await loadJournal())[date];
      await saveEntry({
        ...(prev?.shared ? { shared: true } : {}),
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
    <section aria-labelledby="jo-h">
      <p id="jo-h" className="sr-only">{evening ? "Evening close" : "Your reflection"}</p>
      <div className="card journal-card">
        {children}

        {evening && text.trim() && (
          <p style={{ margin: 0, font: "400 13px/1.5 var(--body)", color: "var(--muted)" }}>
            <span style={{ color: "var(--soft)" }}>This morning you wrote:</span> {text.length > 180 ? `${text.slice(0, 180)}…` : text}
          </p>
        )}
        <textarea className="journal" rows={4} value={value} aria-label={evening ? "Close the day" : "Your reflection"}
          placeholder={evening ? "Close the day…" : "Begin here…"}
          onChange={(e) => { setValue(e.target.value); setSaved(false); }} />
        {/* Energy check-in after the writing (Kat, 2026-12-18): the four elements, two energies each. */}
        <div role="group" aria-labelledby="mood-h" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, paddingTop: 22, borderTop: "1px solid rgba(226,182,92,.14)" }}>
          <p id="mood-h" style={{ margin: 0, font: "italic 500 18px/1.3 var(--display)", color: "var(--cream)" }}>How does your energy feel?</p>
          <div className="energy-grid">
            {ELEMENTS.map((el) => (
              <div key={el.name} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                <span style={{ display: "flex", alignItems: "center", gap: 5, font: "600 9px var(--body)", letterSpacing: ".16em", textTransform: "uppercase", color: el.color }}>
                  <svg width="11" height="11" viewBox="0 0 14 14" aria-hidden="true"><path d={el.tri} fill="none" stroke={el.color} strokeWidth="1.3" strokeLinejoin="round" /></svg>
                  {el.name}
                </span>
                {el.moods.map((m) => {
                  const on = mood === m.name;
                  return (
                    <button key={m.name} type="button" aria-pressed={on} className="energy"
                      onClick={() => { setMood(on ? "" : m.name); setSaved(false); }}
                      style={{ ["--el" as string]: el.color }}>
                      <span aria-hidden="true" className="energy-dot" />{m.name}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          {MOOD_INFO[mood] && (
            <p aria-live="polite" style={{ margin: 0, font: "italic 400 15px/1.4 var(--display)", color: MOOD_INFO[mood].color }}>{MOOD_INFO[mood].note}</p>
          )}
        </div>

        <div style={{ display: "flex", justifyContent: "center" }}>
          <button type="button" className="btn-save" onClick={save} disabled={!canSave} data-saved={saved || undefined}>
            <svg width="12" height="12" viewBox="-6 -6 12 12" aria-hidden="true"><path d="M0,-6 L1.6,-1.6 6,0 1.6,1.6 0,6 -1.6,1.6 -6,0 -1.6,-1.6Z" fill="currentColor" /></svg>
            {saved ? "Saved to your journal" : "Save reflection"}
          </button>
        </div>
        {error && <p role="alert" style={{ margin: 0, color: "#f0a0a0", font: "500 13px var(--body)" }}>Not saved: {error}</p>}
      </div>
    </section>
  );
}
