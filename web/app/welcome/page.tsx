"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

const SIGNS = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];

/** A slow-turning zodiac wheel with a sacred-geometry centre. */
function WelcomeWheel() {
  return (
    <svg viewBox="0 0 300 300" width="260" height="260" aria-hidden="true" className="welcome-wheel">
      <defs>
        <radialGradient id="wg" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(143,214,210,.25)" />
          <stop offset="70%" stopColor="rgba(143,214,210,0)" />
        </radialGradient>
      </defs>
      <circle cx="150" cy="150" r="150" fill="url(#wg)" />
      <g className="welcome-spin" fill="none" stroke="#e2b65c">
        <circle cx="150" cy="150" r="140" strokeWidth="1" />
        <circle cx="150" cy="150" r="112" strokeWidth=".8" />
        {SIGNS.map((_, i) => {
          const a = (i * 30 * Math.PI) / 180;
          return <line key={i} x1={150 + 112 * Math.cos(a)} y1={150 + 112 * Math.sin(a)} x2={150 + 140 * Math.cos(a)} y2={150 + 140 * Math.sin(a)} strokeWidth=".8" />;
        })}
        {SIGNS.map((s, i) => {
          const a = ((i * 30 + 15) * Math.PI) / 180;
          return (
            <text key={s} x={150 + 126 * Math.cos(a)} y={150 + 126 * Math.sin(a)} fill="#f3d48f" stroke="none"
              fontSize="14" textAnchor="middle" dominantBaseline="central">{s}{"\uFE0E"}</text>
          );
        })}
      </g>
      <g fill="none" stroke="#f3d48f" strokeWidth=".7" opacity=".8">
        <circle cx="150" cy="150" r="78" />
        <polygon points="150,78 212.4,186 87.6,186" />
        <polygon points="150,222 87.6,114 212.4,114" />
        <circle cx="150" cy="150" r="36" />
      </g>
      <path d="M150 128 L155 145 L172 150 L155 155 L150 172 L145 155 L128 150 L145 145 Z" fill="#f3d48f" />
    </svg>
  );
}

export default function WelcomePage() {
  const router = useRouter();

  function skip() {
    localStorage.setItem("bv-welcomed", "1");
    router.push("/");
  }

  return (
    <main className="sky welcome">
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22, maxWidth: 380, padding: "48px 24px", textAlign: "center" }}>
        <WelcomeWheel />
        <h1 style={{ margin: 0, font: "600 34px/1.1 var(--display)", color: "var(--cream)", letterSpacing: ".02em" }}>
          BEYOND<span style={{ fontStyle: "italic", color: "var(--gold)" }}>the</span>VEIL
        </h1>
        <p style={{ margin: 0, font: "500 20px/1.4 var(--display)", fontStyle: "italic", color: "var(--gold-light)" }}>Your sky, read gently.</p>
        <p style={{ margin: 0, font: "400 14px/1.6 var(--body)", color: "var(--muted)" }}>
          A daily Word, a true quote, and a story of how today’s planets move through your own chart, in Western or Vedic.
        </p>
        <Link href="/welcome/setup" className="btn-gold" style={{ width: "100%", textAlign: "center", textDecoration: "none" }}>Begin</Link>
        <button type="button" className="link-btn" onClick={skip}>My chart is already set</button>
      </div>
    </main>
  );
}
