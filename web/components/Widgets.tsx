"use client";

import { MoonIcon } from "./MoonIcon";

export interface WidgetData {
  word: string; moon_title: string; moon_sign: string; illumination: number; waxing: boolean;
  next?: { title: string; day: string };
}

const box: React.CSSProperties = {
  boxSizing: "border-box", borderRadius: 24, background: "linear-gradient(160deg, #10243a, #070d1a)",
  border: "1px solid rgba(226,182,92,.35)", boxShadow: "0 10px 30px rgba(0,0,0,.5)",
};

function Star({ size = 12 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0l2.2 9.8L24 12l-9.8 2.2L12 24l-2.2-9.8L0 12l9.8-2.2z" fill="#f3d48f" /></svg>;
}

export function SmallWidget({ d }: { d: WidgetData }) {
  return (
    <div role="img" aria-label={`Small widget: ${d.word}, ${d.moon_title}`} style={{ ...box, width: 160, height: 160, padding: 14, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <MoonIcon fraction={d.illumination} waxing={d.waxing} size={30} /><Star />
      </div>
      <div>
        <div style={{ font: "600 24px/1 var(--display)", letterSpacing: ".06em", color: "var(--gold-light)", textShadow: "0 0 12px rgba(226,182,92,.5)", overflowWrap: "anywhere" }}>{d.word}</div>
        <div style={{ marginTop: 4, font: "400 11px/1.3 var(--body)", color: "#b8c3cd" }}>Moon in {d.moon_sign} · {Math.round(d.illumination * 100)}% lit</div>
      </div>
    </div>
  );
}

export function MediumWidget({ d }: { d: WidgetData }) {
  return (
    <div role="img" aria-label={`Medium widget: ${d.word}, ${d.moon_title}${d.next ? `, next ${d.next.title} ${d.next.day}` : ""}`}
      style={{ ...box, width: "100%", padding: "14px 16px", display: "flex", gap: 14, alignItems: "center" }}>
      <MoonIcon fraction={d.illumination} waxing={d.waxing} size={64} />
      <div style={{ minWidth: 0, flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
        <div style={{ font: "600 24px/1 var(--display)", letterSpacing: ".06em", color: "var(--gold-light)" }}>{d.word}</div>
        <div style={{ font: "400 12px/1.4 var(--body)", color: "var(--text)" }}>{d.moon_title}</div>
        {d.next && <div style={{ font: "400 12px/1.4 var(--body)", color: "#b8c3cd" }}>Next: <span style={{ color: "var(--gold)" }}>{d.next.title}</span> · {d.next.day}</div>}
      </div>
    </div>
  );
}
