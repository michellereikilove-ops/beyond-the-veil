"use client";

import { useEffect, useState } from "react";

const KEY = "bv-journal";

interface Entry {
  date: string;
  word: string;
  tags: string[];
  text: string;
  saved: string;
}

function load(): Record<string, Entry> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}

/** Journal box. Entries stay on this device for now (one per day). */
export function Reflection({ date, word, tags, prompt }: { date: string; word: string; tags: string[]; prompt: string }) {
  const [text, setText] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const e = load()[date];
    setText(e?.text ?? "");
    setSaved(Boolean(e));
  }, [date]);

  function save() {
    const all = load();
    all[date] = { date, word, tags, text, saved: new Date().toISOString() };
    localStorage.setItem(KEY, JSON.stringify(all));
    setSaved(true);
  }

  return (
    <section className="card" aria-labelledby="jo-h" style={{ gap: 12 }}>
      <p id="jo-h" className="label">Your reflection</p>
      <label style={{ display: "flex", flexDirection: "column", gap: 6, font: "400 12px var(--body)", color: "var(--muted)" }}>
        Write what comes up. It’s saved with today’s Word and transits.
        <textarea className="journal" rows={4} value={text} placeholder={prompt.replace(/^Sit with this:\s*/, "")}
          onChange={(e) => { setText(e.target.value); setSaved(false); }} />
      </label>
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <button type="button" className="btn-gold" onClick={save} disabled={!text.trim()}>{saved ? "Saved ✓" : "Save to journal"}</button>
        <span className="muted" style={{ font: "400 12px var(--body)" }}>Tagged: {[word, ...tags].join(" · ")}</span>
      </div>
    </section>
  );
}
