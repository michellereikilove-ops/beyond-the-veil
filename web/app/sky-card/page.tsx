"use client";

import { useEffect, useRef, useState } from "react";
import { EngineError, Loading, Shell } from "@/components/Shell";
import { api } from "@/lib/api";
import { cardFile, drawSkyCard, loadCardFonts, type SkyCardData } from "@/lib/skyCard";
import { useTradition } from "@/lib/useTradition";

/** Sky card: a branded picture of today's sky for everyone (no one's chart), phone story
 * size, to download or share. Kept on its own page so it can be removed on its own
 * (Kat, 2026-12-18): delete this folder, lib/skyCard.ts, the menu entry, and the engine's
 * skycard.py with its /api/sky-card route. */
export default function SkyCardPage() {
  const [tradition, setTradition] = useTradition();
  const [card, setCard] = useState<SkyCardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    const date = new URLSearchParams(window.location.search).get("date");
    const q = new URLSearchParams({ tradition });
    if (date) q.set("date", date);
    api<SkyCardData>(`/sky-card?${q}`)
      .then((d) => !cancelled && setCard(d))
      .catch((e) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, [tradition]);

  const c = card && card.tradition === tradition ? card : null;
  return (
    <Shell kicker={"\u00a0"} title="Sky card" tradition={tradition} onTradition={setTradition}>
      {error ? <EngineError error={error} /> : !c ? <Loading /> : <Card d={c} />}
    </Shell>
  );
}

function Card({ d }: { d: SkyCardData }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setReady(false);
    loadCardFonts().then(() => {
      if (cancelled || !ref.current) return;
      drawSkyCard(ref.current, d);
      setReady(true);
      // Phones (Android Chrome, iPhone Safari) can hand the picture straight to Instagram, etc.
      const probe = new File([new Blob()], "probe.png", { type: "image/png" });
      setCanShare(typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [probe] }));
    });
    return () => { cancelled = true; };
  }, [d]);

  async function download() {
    if (!ref.current) return;
    const file = await cardFile(ref.current, d);
    if (!file) return;
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  async function share() {
    if (!ref.current) return;
    const file = await cardFile(ref.current, d);
    if (!file) return;
    try {
      await navigator.share({ files: [file], title: `Today's sky · ${d.date_label}` });
      setNote(null);
    } catch (e) {
      if ((e as Error).name !== "AbortError") setNote("Sharing didn’t work here. Use Download instead.");
    }
  }

  return (
    <main className="main" style={{ alignItems: "center", gap: 14 }}>
      <p className="muted" style={{ margin: "0 0 4px", textAlign: "center", maxWidth: 420, font: "400 13px/1.5 var(--body)" }}>
        Today&apos;s sky for everyone, sized for a phone story. Nothing from your chart is on it.
      </p>
      <canvas
        ref={ref}
        width={1080}
        height={1920}
        role="img"
        aria-label={`Sky card for ${d.weekday}, ${d.date_label}: ${d.moon.phase} in ${d.moon.sign}. Word: ${d.word}. ${d.energy} Quote: ${d.quote.text}, ${d.quote.author}.`}
        style={{ width: "min(100%, 400px)", height: "auto", aspectRatio: "9 / 16", borderRadius: 18,
          boxShadow: "0 0 40px rgba(52,128,140,.35), 0 0 0 1px rgba(226,182,92,.3)", opacity: ready ? 1 : 0, transition: "opacity .5s" }}
      />
      <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap", marginTop: 6 }}>
        {canShare && <button type="button" className="btn-gold" onClick={share} disabled={!ready}>Share</button>}
        <button type="button" className={canShare ? undefined : "btn-gold"} onClick={download} disabled={!ready}
          style={canShare ? { minHeight: 44, padding: "0 20px", borderRadius: 999, border: "1px solid rgba(226,182,92,.5)",
            background: "transparent", color: "var(--gold)", cursor: "pointer", font: "600 14px var(--body)" } : undefined}>
          Download image
        </button>
      </div>
      {note && <p role="status" className="muted" style={{ margin: 0, textAlign: "center" }}>{note}</p>}
    </main>
  );
}
