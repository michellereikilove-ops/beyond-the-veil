"use client";

/** The journal lives on this device (localStorage), one entry per day. */
export const JOURNAL_KEY = "bv-journal";

export interface JournalEntry {
  date: string;          // YYYY-MM-DD
  word: string;
  tags: string[];        // short sky tags, e.g. "Moon opposite Sun", "Full Moon"
  keys?: string[];       // filter keys: newmoon, fullmoon, retro, and planet keys (saturn, venus…)
  prompt?: string;
  tradition?: string;
  text: string;
  saved: string;         // ISO time
}

export function loadJournal(): Record<string, JournalEntry> {
  try {
    return JSON.parse(localStorage.getItem(JOURNAL_KEY) ?? "{}");
  } catch {
    return {};
  }
}

export function saveEntry(e: JournalEntry) {
  const all = loadJournal();
  all[e.date] = e;
  localStorage.setItem(JOURNAL_KEY, JSON.stringify(all));
}

export function deleteEntry(date: string) {
  const all = loadJournal();
  delete all[date];
  localStorage.setItem(JOURNAL_KEY, JSON.stringify(all));
}

/** Older entries (milestone 1) only had glyph tags: derive what we can. */
export function keysOf(e: JournalEntry): string[] {
  if (e.keys) return e.keys;
  const t = e.tags.join(" ").toLowerCase();
  const out: string[] = [];
  for (const p of ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"]) if (t.includes(p)) out.push(p);
  if (t.includes("new moon")) out.push("newmoon");
  if (t.includes("full moon")) out.push("fullmoon");
  if (t.includes("℞") || t.includes("retrograde")) out.push("retro");
  return out;
}
