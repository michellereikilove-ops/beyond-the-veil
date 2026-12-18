"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Account } from "@/components/Account";
import { Shell } from "@/components/Shell";
import { MediumWidget, SmallWidget, type WidgetData } from "@/components/Widgets";
import { ALERT_ROWS, chooseAlerts, disableAlerts, enableAlerts, loadPrefs, MAX_PER_DAY, savePrefs, type Alert } from "@/lib/alerts";
import { api } from "@/lib/api";
import { englishVoices, getNarrator, getVoiceName, NARRATORS, preview, setNarrator, setVoiceName } from "@/lib/narrator";
import { useTradition } from "@/lib/useTradition";

export default function SettingsPage() {
  const [tradition] = useTradition();
  const [prefs, setPrefs] = useState<Record<string, boolean>>({});
  const [on, setOn] = useState(false);
  const [perm, setPerm] = useState<string>("default");
  const [alerts, setAlerts] = useState<Alert[] | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [widget, setWidget] = useState<WidgetData | null>(null);
  const [narrator, setN] = useState("selene");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voice, setVoice] = useState<string>("");

  useEffect(() => {
    setPrefs(loadPrefs());
    setOn(localStorage.getItem("bv-alerts-on") === "1");
    setPerm(typeof Notification === "undefined" ? "unsupported" : Notification.permission);
    setN(getNarrator().id);
    setVoice(getVoiceName() ?? "");
    const load = () => setVoices(englishVoices());
    load();
    if ("speechSynthesis" in window) window.speechSynthesis.onvoiceschanged = load;
  }, []);

  useEffect(() => {
    api<{ date: string; alerts: Alert[] }>(`/alerts?tradition=${tradition}`).then((d) => { setAlerts(d.alerts); setDay(d.date); }).catch(() => setAlerts([]));
    api<WidgetData>(`/widget?tradition=${tradition}`).then(setWidget).catch(() => setWidget(null));
  }, [tradition]);

  function toggle(k: string) {
    const next = { ...prefs, [k]: !prefs[k] };
    setPrefs(next);
    savePrefs(next);
  }

  async function master() {
    if (on) { disableAlerts(); setOn(false); return; }
    const p = await enableAlerts();
    setPerm(p);
    setOn(p === "granted");
  }

  const preview3 = alerts ? chooseAlerts(alerts, prefs) : [];
  const today = day ? new Date(day + "T12:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) : "";

  return (
    <Shell kicker="Alerts, voice and account" title="Settings">
      <main className="main" style={{ gap: 18 }}>
        <section aria-labelledby="pv-h" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <p id="pv-h" className="label">Today’s alerts</p>
          <div aria-label="Lock screen preview" style={{ padding: "26px 14px 18px", borderRadius: 26, background: "radial-gradient(circle at 50% 0%, rgba(52,128,140,.5), transparent 60%), #050a14", border: "1px solid rgba(226,182,92,.2)", display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ textAlign: "center", font: "500 15px var(--body)", color: "var(--text)", marginBottom: 6 }}>{today}</div>
            {alerts === null ? <p className="muted" style={{ textAlign: "center", margin: 0 }}>Reading the sky…</p>
              : preview3.length === 0 ? <p className="muted" style={{ textAlign: "center", margin: 0, font: "400 13px var(--body)" }}>Nothing to send today with these settings.</p>
              : preview3.map((a, i) => (
                <div key={i} style={{ display: "flex", gap: 12, padding: "12px 14px", borderRadius: 18, background: "rgba(30,44,64,.85)" }}>
                  <div style={{ flex: "none", width: 36, height: 36, borderRadius: 9, background: "#0a1424", border: `1px solid ${a.kind === "retro" ? "#b79cf0" : "#e2b65c"}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0l2.2 9.8L24 12l-9.8 2.2L12 24l-2.2-9.8L0 12l9.8-2.2z" fill="#f3d48f" /></svg>
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8, font: "600 13px var(--body)", color: "var(--cream)" }}>
                      <span>{a.title}</span>
                      <span style={{ fontWeight: 400, color: "var(--muted)", whiteSpace: "nowrap" }}>{new Date(a.at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</span>
                    </div>
                    <div style={{ font: "400 13px/1.4 var(--body)", color: "var(--text)" }}>{a.body}</div>
                  </div>
                </div>
              ))}
          </div>
        </section>

        <section aria-labelledby="al-h" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <p id="al-h" className="label">Alerts</p>
          <div className="card" style={{ padding: "14px 16px", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ flex: 1 }}>
                <div style={{ font: "600 14px var(--body)", color: "var(--cream)" }}>Notifications on this device</div>
                <div className="muted" style={{ font: "400 12px/1.4 var(--body)" }}>
                  {perm === "unsupported" ? "This browser can’t show notifications." : perm === "denied" ? "Blocked in your browser settings. Allow notifications for this site to turn them on." : "Shown while the app is open in a tab or installed on your home screen."}
                </div>
              </div>
              <button type="button" role="switch" aria-checked={on} aria-label="Notifications on this device" className="switch" onClick={master} disabled={perm === "unsupported"} />
            </div>
          </div>
          {ALERT_ROWS.map((r) => (
            <div key={r.k} className="card" style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: "14px 16px" }}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ font: "600 14px var(--body)", color: "var(--cream)" }}>{r.title}</div>
                <div className="muted" style={{ font: "400 12px/1.4 var(--body)" }}>{r.desc} · {r.when}</div>
              </div>
              <button type="button" role="switch" aria-checked={!!prefs[r.k]} aria-label={r.title} className="switch" onClick={() => toggle(r.k)} />
            </div>
          ))}
          <p className="muted" style={{ margin: 0, font: "400 12px/1.5 var(--body)" }}>
            Quiet hours: 10 PM – 7 AM. Alerts are gentle and never more than {MAX_PER_DAY} a day.
          </p>
        </section>

        <section id="narrator" aria-labelledby="na-h" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <p id="na-h" className="label">Narrator</p>
          {NARRATORS.map((n) => (
            <button key={n.id} type="button" aria-pressed={narrator === n.id} onClick={() => { setN(n.id); setNarrator(n.id); preview(n); }}
              style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 56, padding: "0 14px", borderRadius: 14, cursor: "pointer", textAlign: "left", color: "var(--cream)",
                border: `1px solid ${narrator === n.id ? "var(--gold)" : "rgba(226,182,92,.3)"}`, background: narrator === n.id ? "rgba(226,182,92,.14)" : "rgba(6,11,22,.6)" }}>
              <span aria-hidden="true" style={{ width: 32, height: 32, borderRadius: "50%", flex: "none", border: "1.5px solid #e2b65c", color: "#f3d48f", background: "radial-gradient(circle, rgba(226,182,92,.22) 0%, rgba(226,182,92,.06) 60%, rgba(6,11,22,.4) 100%)", boxShadow: "0 0 10px rgba(226,182,92,.3), inset 0 0 8px rgba(226,182,92,.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z" /></svg>
              </span>
              <span style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ font: "600 14px var(--body)" }}>{n.name}</span>
                <span className="muted" style={{ font: "400 12px var(--body)" }}>{n.desc}</span>
              </span>
            </button>
          ))}
          {voices.length > 0 && (
            <label style={{ display: "flex", flexDirection: "column", gap: 6, font: "500 13px var(--body)" }}>
              Device voice
              <select className="field" value={voice} onChange={(e) => { setVoice(e.target.value); setVoiceName(e.target.value || null); }}>
                <option value="">Automatic (a soft female voice if your device has one)</option>
                {voices.map((v) => <option key={v.name} value={v.name}>{v.name}</option>)}
              </select>
            </label>
          )}
          <p className="muted" style={{ margin: 0, font: "400 12px/1.5 var(--body)" }}>
            Narrators use your device’s own voices for now, each with its own pace and tone. A studio narrator voice can replace them later.
          </p>
        </section>

        <section aria-labelledby="wi-h" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <p id="wi-h" className="label">Widgets</p>
          {widget ? (
            <>
              <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}><SmallWidget d={widget} /></div>
              <MediumWidget d={widget} />
            </>
          ) : <p className="muted" style={{ margin: 0 }}>Widget preview needs the chart engine.</p>}
          <p className="muted" style={{ margin: 0, font: "400 12px/1.5 var(--body)" }}>
            A preview of your home and lock screen widgets. They can be placed on your phone once the app is packaged for the app stores.
          </p>
        </section>

        <section aria-labelledby="ch-h" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <p id="ch-h" className="label">Your chart</p>
          <Link href="/welcome/setup" className="card" style={{ padding: "14px 16px", gap: 4, textDecoration: "none" }}>
            <span style={{ font: "600 14px var(--body)", color: "var(--cream)" }}>Birth data</span>
            <span className="muted" style={{ font: "400 12px var(--body)" }}>Check your birth time, time zone and place</span>
          </Link>
          <Link href="/welcome" style={{ font: "500 13px var(--body)" }}>See the welcome again</Link>
        </section>

        <Account />
      </main>
    </Shell>
  );
}
