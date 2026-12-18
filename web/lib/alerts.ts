"use client";

import { api } from "./api";
import type { Tradition } from "./types";

export interface Alert { kind: string; at: string; priority: number; title: string; body: string; url: string }

export const ALERT_ROWS = [
  { k: "word", title: "Morning Word", desc: "Your Word and Moon each day", when: "7:00 AM", dflt: true },
  { k: "retro", title: "Retrograde alerts", desc: "One day before a planet stations", when: "1 day before", dflt: true },
  { k: "void", title: "Void-of-course Moon", desc: "When a long window opens, so you can pause", when: "At start", dflt: false },
  { k: "exact", title: "Exact aspects to your chart", desc: "When a strong transit is exact", when: "8:00 AM", dflt: true },
  { k: "lunation", title: "New and Full Moons", desc: "An intention or release prompt", when: "At the moment", dflt: true },
] as const;

const PREFS = "bv-alerts";
const SHOWN = "bv-alerts-shown";
export const QUIET = { from: 22, to: 7 };
export const MAX_PER_DAY = 3;

export function loadPrefs(): Record<string, boolean> {
  let saved: Record<string, boolean> = {};
  try { saved = JSON.parse(localStorage.getItem(PREFS) ?? "{}"); } catch { /* ignore */ }
  return Object.fromEntries(ALERT_ROWS.map((r) => [r.k, saved[r.k] ?? r.dflt]));
}

export function savePrefs(p: Record<string, boolean>) { localStorage.setItem(PREFS, JSON.stringify(p)); }

export function enabled(): boolean {
  return localStorage.getItem("bv-alerts-on") === "1" && typeof Notification !== "undefined" && Notification.permission === "granted";
}

function isQuiet(d: Date) { const h = d.getHours(); return h >= QUIET.from || h < QUIET.to; }

/** Ask the browser for permission and register the service worker. */
export async function enableAlerts(): Promise<NotificationPermission> {
  if (typeof Notification === "undefined") return "denied";
  const perm = await Notification.requestPermission();
  if (perm === "granted") {
    localStorage.setItem("bv-alerts-on", "1");
    if ("serviceWorker" in navigator) await navigator.serviceWorker.register("/sw.js");
  }
  return perm;
}

export function disableAlerts() { localStorage.setItem("bv-alerts-on", "0"); }

async function show(a: Alert) {
  const opts: NotificationOptions = { body: a.body, icon: "/icon.svg", badge: "/icon.svg", tag: `${a.kind}-${a.at}`, data: { url: a.url } };
  const reg = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
  if (reg) await reg.showNotification(a.title, opts);
  else new Notification(a.title, opts);
}

/** Alerts that would be sent today after toggles, quiet hours and the daily limit. */
export function chooseAlerts(all: Alert[], prefs: Record<string, boolean>): Alert[] {
  const on = all.filter((a) => prefs[a.kind]);
  const best = [...on].sort((a, b) => a.priority - b.priority).slice(0, MAX_PER_DAY);
  return on.filter((a) => best.includes(a)).map((a) => {
    const at = new Date(a.at);
    if (!isQuiet(at)) return a;
    const moved = new Date(at);
    if (at.getHours() < QUIET.to) moved.setHours(QUIET.to, 0, 0, 0);
    else return null; // late evening: skip rather than wake you
    return { ...a, at: moved.toISOString() };
  }).filter((a): a is Alert => a !== null);
}

/** Show any of today's alerts that are due and not yet shown (runs while the app is open). */
export async function runDueAlerts(tradition: Tradition) {
  if (!enabled()) return;
  const d = await api<{ date: string; alerts: Alert[] }>(`/alerts?tradition=${tradition}`);
  const shown: string[] = JSON.parse(localStorage.getItem(SHOWN) ?? "[]");
  const now = new Date();
  for (const a of chooseAlerts(d.alerts, loadPrefs())) {
    const id = `${d.date}|${a.kind}|${a.title}|${a.at}`;
    if (shown.includes(id) || new Date(a.at) > now) continue;
    await show(a);
    shown.push(id);
  }
  localStorage.setItem(SHOWN, JSON.stringify(shown.slice(-60)));
}
