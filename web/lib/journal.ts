"use client";

import { api } from "@/lib/api";

/**
 * The journal is saved on the server for whoever is signed in, so it shows on every device.
 * Entries written before that lived in this browser (localStorage); they are copied up once.
 */
export const JOURNAL_KEY = "bv-journal";

export interface JournalEntry {
  date: string;          // YYYY-MM-DD
  word: string;
  tags: string[];        // short sky tags, e.g. "Moon opposite Sun", "Full Moon"
  keys?: string[];       // filter keys: newmoon, fullmoon, retro, and planet keys (saturn, venus…)
  prompt?: string;
  tradition?: string;
  text: string;
  evening?: string;      // evening close, written after 6 PM
  mood?: string;         // energy check-in
  shared?: boolean;      // shared or saved today's sky card; lights that day's star
  saved: string;         // ISO time
}

const json = { "Content-Type": "application/json" };

async function copyUpOldEntries() {
  let local: Record<string, JournalEntry> = {};
  try { local = JSON.parse(localStorage.getItem(JOURNAL_KEY) ?? "{}"); } catch { /* unreadable: leave it */ return; }
  const list = Object.values(local);
  if (list.length) await api("/journal/import", { method: "POST", headers: json, body: JSON.stringify(list) });
  localStorage.removeItem(JOURNAL_KEY);
}

export async function loadJournal(): Promise<Record<string, JournalEntry>> {
  if (localStorage.getItem(JOURNAL_KEY)) await copyUpOldEntries().catch(() => undefined);
  return (await api<{ entries: Record<string, JournalEntry> }>("/journal")).entries;
}

export async function saveEntry(e: JournalEntry) {
  await api(`/journal/${e.date}`, { method: "PUT", headers: json, body: JSON.stringify(e) });
}

/** Sharing the day's sky card lights that day's star: mark it on the day's entry, keeping what's there. */
export async function markShared(base: Omit<JournalEntry, "text" | "saved">) {
  const prev = (await loadJournal())[base.date];
  await saveEntry({ ...base, ...prev, text: prev?.text ?? "", shared: true, saved: new Date().toISOString() });
}

export async function deleteEntry(date: string) {
  await api(`/journal/${date}`, { method: "DELETE" });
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
