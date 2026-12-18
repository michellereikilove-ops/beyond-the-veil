"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { loadJournal, saveEntry } from "@/lib/journal";

/** Journal box on Today. Entries stay on this device (one per day). */
export function Reflection({ date, word, tags, keys, prompt, tradition }: {
  date: string; word: string; tags: string[]; keys: string[]; prompt: string; tradition: string;
}) {
  const [text, setText] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const e = loadJournal()[date];
    setText(e?.text ?? "");
    setSaved(Boolean(e));
  }, [date]);

  function save() {
    saveEntry({ date, word, tags, keys, prompt: prompt.replace(/^Sit with this:\s*/, ""), tradition, text, saved: new Date().toISOString() });
    setSaved(true);
  }

  return (
    <section className="card" aria-labelledby="jo-h" style={{ gap: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
        <p id="jo-h" className="label">Your reflection</p>
        <Link href="/journal" style={{ font: "500 12px var(--body)" }}>Open journal</Link>
      </div>
      <label style={{ display: "flex", flexDirection: "column", gap: 6, font: "400 12px var(--body)", color: "var(--muted)" }}>
        Write what comes up. It’s saved with today’s Word and sky, on this device only.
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
