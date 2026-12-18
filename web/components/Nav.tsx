"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ICONS: Record<string, React.ReactNode> = {
  Today: <><circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" /></>,
  Reflect: <><path d="M12 3c4 4 4 14 0 18M12 3c-4 4-4 14 0 18" /><path d="M12 7.5l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z" /></>,
  Chart: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" /><path d="M12 3v18M3 12h18" /></>,
  Synastry: <><circle cx="9" cy="12" r="6" /><circle cx="15" cy="12" r="6" /></>,
  Calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4M7.5 14h2M11 14h2M14.5 14h2M7.5 17.5h2M11 17.5h2" /></>,
  Forecast: <><path d="M3 17l5-5 4 4 8-8" /><path d="M15 8h5v5" /></>,
  Guide: <><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" /><path d="M4 21V5M8 7h7" /></>,
  "Sky card": <><rect x="6" y="2.5" width="12" height="19" rx="2" /><path d="M12 7.5l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z" /><path d="M9 18h6" /></>,
  Journal: <><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" /><path d="M9 8h6M9 12h6" /></>,
  Settings: <><circle cx="12" cy="12" r="3" /><path strokeLinejoin="round" d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>,
};
const TABS: { name: string; href: string }[] = [
  { name: "Today", href: "/" },
  { name: "Reflect", href: "/reflect" },
  { name: "Chart", href: "/chart" },
  // Synastry lives at the bottom of Chart now (Kat, 2026-12-18): a smaller menu.
  // Calendar and Forecast are one page: Week, Month, Year (Kat, 2026-12-18).
  { name: "Calendar", href: "/calendar" },
  { name: "Guide", href: "/guide" },
];
/** Settings sits at the end of the menu, after Guide; the journal lives on Reflect (Kat, 2026-12-18). */
const EXTRAS: { name: string; href: string }[] = [
  // Shareable daily sky card, its own tab so it can be removed on its own (Kat, 2026-12-18).
  { name: "Sky card", href: "/sky-card" },
  { name: "Settings", href: "/settings" },
];

function Icon({ name }: { name: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">{ICONS[name]}</svg>
  );
}

export function Nav({ variant }: { variant: "bar" | "rail" }) {
  const path = usePathname() ?? "/";
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <nav aria-label="Main" className={variant === "bar" ? "nav" : "rail"}>
      {variant === "rail" && <Logo />}
      {TABS.map((t) => (
        <Link key={t.name} href={t.href} aria-current={active(t.href) ? "page" : undefined}><Icon name={t.name} /><span>{t.name}</span></Link>
      ))}
      {variant === "rail" && <span aria-hidden="true" style={{ flex: 1 }} />}
      {EXTRAS.map((t) => (
        <Link key={t.name} href={t.href} className="extra" aria-current={active(t.href) ? "page" : undefined}><Icon name={t.name} /><span>{t.name}</span></Link>
      ))}
    </nav>
  );
}

export function Logo() {
  return (
    <span style={{ font: "600 18px var(--display)", letterSpacing: ".2em", color: "var(--gold)", padding: "0 0 18px" }}>
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" style={{ marginRight: 6, verticalAlign: -1 }}>
        <path d="M12 0l2.2 9.8L24 12l-9.8 2.2L12 24l-2.2-9.8L0 12l9.8-2.2z" fill="#f3d48f" />
      </svg>
      BEYOND<span style={{ fontStyle: "italic", letterSpacing: ".05em" }}>the</span>VEIL
    </span>
  );
}
