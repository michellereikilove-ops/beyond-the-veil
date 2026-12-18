"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { fieldStyle, labelStyle, PlaceField, type Where } from "@/components/PlaceField";
import { api } from "@/lib/api";
import { getNarrator, NARRATORS, preview, setNarrator } from "@/lib/narrator";
import { useTradition } from "@/lib/useTradition";

interface Profile {
  name: string; date: string; time: string; time_unknown?: boolean; place: string; lat: number; lon: number;
  tz: string; utc_offset: string | null; offset_used?: string; zone_abbr?: string;
}

/** Offset of a zone at a moment, as "+HH:MM", from the browser's time-zone data. */
function offsetAt(tz: string, when: Date): string | null {
  try {
    const part = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "longOffset" })
      .formatToParts(when).find((p) => p.type === "timeZoneName")?.value ?? "";
    if (part === "GMT") return "+00:00";
    const m = part.match(/GMT([+-]\d{2}):?(\d{2})?/);
    return m ? `${m[1]}:${m[2] ?? "00"}` : null;
  } catch { return null; }
}
/** "-05:00" -> "UTC−5", "+05:30" -> "UTC+5:30". */
const short = (o: string) => `UTC${o[0] === "-" ? "−" : "+"}${Number(o.slice(1, 3))}${o.slice(4) === "00" ? "" : ":" + o.slice(4)}`;
const toMin = (o: string) => (o[0] === "-" ? -1 : 1) * (Number(o.slice(1, 3)) * 60 + Number(o.slice(4, 6)));

/** The clock offset on the birth date, and the zone's standard offset if it differs. */
function clockOptions(tz: string, date: string, time: string) {
  if (!tz || !date) return null;
  const y = Number(date.slice(0, 4));
  const local = new Date(`${date}T${time || "12:00"}:00Z`);
  const onDate = offsetAt(tz, local);
  const jan = offsetAt(tz, new Date(Date.UTC(y, 0, 15)));
  const jul = offsetAt(tz, new Date(Date.UTC(y, 6, 15)));
  if (!onDate || !jan || !jul) return null;
  const standard = toMin(jan) <= toMin(jul) ? jan : jul;
  return { onDate, standard, differs: onDate !== standard };
}

export default function SetupPage() {
  const router = useRouter();
  const [tradition, setTradition] = useTradition();
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [unknown, setUnknown] = useState(false);
  const [where, setWhere] = useState<Where | null>(null);
  const [initialWhere, setInitialWhere] = useState<Where | null | undefined>(undefined);
  const [clock, setClock] = useState<"auto" | "standard">("auto");
  const [narrator, setN] = useState("selene");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setN(getNarrator().id);
    api<Profile>("/profile").then((p) => {
      setName(p.name); setDate(p.date); setTime(p.time_unknown ? "" : p.time); setUnknown(!!p.time_unknown);
      setInitialWhere({ place: p.place, lat: p.lat, lon: p.lon, tz: p.tz });
      setWhere({ place: p.place, lat: p.lat, lon: p.lon, tz: p.tz });
      if (p.utc_offset) setClock("standard");
    }).catch(() => setInitialWhere(null));
  }, []);

  const opts = where ? clockOptions(where.tz, date, time) : null;
  const ready = name.trim() && date && (unknown || time) && where;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!ready || !where) return;
    setSaving(true); setError("");
    try {
      await api("/profile", {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(), date, time: unknown ? null : time, time_unknown: unknown,
          place: where.place, lat: where.lat, lon: where.lon, tz: where.tz,
          utc_offset: clock === "standard" && opts?.differs ? opts.standard : null,
        }),
      });
      setNarrator(narrator);
      localStorage.setItem("bv-welcomed", "1");
      router.push("/chart");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setSaving(false);
    }
  }

  return (
    <main className="sky" style={{ minHeight: "100vh" }}>
      <form onSubmit={save} className="column" style={{ gap: 20, padding: "32px 22px 48px" }}>
        <header style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <Link href="/welcome" className="link-btn" style={{ alignSelf: "flex-start" }}>← Back</Link>
          <p className="label" style={{ marginTop: 10 }}>Your birth chart</p>
          <h1 style={{ margin: 0, font: "600 30px/1.1 var(--display)", color: "var(--cream)" }}>Let’s map your sky</h1>
          <p style={{ margin: 0, font: "400 14px/1.5 var(--body)", color: "var(--muted)" }}>
            Your birth moment sets the wheel. It stays on this device and your own engine.
          </p>
        </header>

        <section className="card" aria-label="Birth data">
          <label style={labelStyle}>Name
            <input style={fieldStyle} value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" required />
          </label>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <label style={labelStyle}>Birth date
              <input type="date" style={fieldStyle} value={date} onChange={(e) => setDate(e.target.value)} min="1800-01-01" max="2399-12-31" required />
            </label>
            <label style={labelStyle}>Birth time
              <input type="time" style={{ ...fieldStyle, opacity: unknown ? 0.4 : 1 }} value={time} onChange={(e) => setTime(e.target.value)} disabled={unknown} required={!unknown} />
            </label>
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: 10, font: "400 13px var(--body)", color: "var(--text)", minHeight: 32 }}>
            <input type="checkbox" checked={unknown} onChange={(e) => setUnknown(e.target.checked)} style={{ width: 18, height: 18, accentColor: "#e2b65c" }} />
            Time unknown (noon is used, and the rising sign and houses are left out)
          </label>
          {initialWhere !== undefined && <PlaceField initial={initialWhere} onChange={setWhere} />}

          {opts?.differs && !unknown && (
            <fieldset style={{ border: 0, padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 8 }}>
              <legend style={{ ...labelStyle, padding: 0, marginBottom: 8 }}>The clock at birth showed</legend>
              <p style={{ margin: 0, font: "400 12px/1.5 var(--body)", color: "var(--muted)" }}>
                Daylight saving was in force on this date. Birth records sometimes still write “standard time”. Pick what the clock in the room actually showed.
              </p>
              <div role="group" className="toggle" aria-label="Clock time">
                <button type="button" aria-pressed={clock === "auto"} onClick={() => setClock("auto")} style={{ flex: 1 }}>Daylight · {short(opts.onDate)}</button>
                <button type="button" aria-pressed={clock === "standard"} onClick={() => setClock("standard")} style={{ flex: 1 }}>Standard · {short(opts.standard)}</button>
              </div>
            </fieldset>
          )}
        </section>

        <section className="card" aria-labelledby="trad-h">
          <p id="trad-h" className="label">Reading tradition</p>
          <div role="group" className="toggle" aria-label="Tradition">
            <button type="button" aria-pressed={tradition === "western"} onClick={() => setTradition("western")} style={{ flex: 1 }}>Western (tropical)</button>
            <button type="button" aria-pressed={tradition === "vedic"} onClick={() => setTradition("vedic")} style={{ flex: 1 }}>Vedic (sidereal)</button>
          </div>
          <p style={{ margin: 0, font: "400 12px var(--body)", color: "var(--muted)" }}>You can switch on any screen.</p>
        </section>

        <section className="card" aria-labelledby="nar-h">
          <p id="nar-h" className="label">Your narrator</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {NARRATORS.map((n) => (
              <div key={n.id} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <button type="button" className="chip" aria-pressed={narrator === n.id} onClick={() => setN(n.id)}
                  style={{ flex: 1, borderRadius: 14, textAlign: "left", minHeight: 52, padding: "8px 14px", flexDirection: "column", alignItems: "flex-start", display: "flex" }}>
                  <span style={{ font: "600 15px var(--display)" }}>{n.name}</span>
                  <span style={{ font: "400 12px var(--body)", opacity: 0.85 }}>{n.desc}</span>
                </button>
                <button type="button" className="icon-btn" aria-label={`Hear ${n.name}`} onClick={() => preview(n)}>▶</button>
              </div>
            ))}
          </div>
          <p style={{ margin: 0, font: "400 12px var(--body)", color: "var(--muted)" }}>Uses your device’s voices for now.</p>
        </section>

        {error && <p role="alert" style={{ margin: 0, color: "#f0a0a0", font: "500 13px var(--body)" }}>{error}</p>}
        <button type="submit" className="btn-gold" disabled={!ready || saving} style={{ opacity: ready ? 1 : 0.5 }}>
          {saving ? "Drawing…" : "Draw my chart"}
        </button>
      </form>
    </main>
  );
}
