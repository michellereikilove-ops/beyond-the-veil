"use client";

import { useEffect, useRef, useState } from "react";
import { cardFile, drawSkyCard, loadCardFonts, type SkyCardData } from "@/lib/skyCard";

/** Sky card: a branded picture of today's sky for everyone (no one's chart), phone story size,
 * to share or download. Lives at the end of Reflect (Kat, 2026-12-18); sharing lights the day's star.
 * To remove it: this file, lib/skyCard.ts, the sky section in app/reflect/page.tsx, and the
 * engine's skycard.py with its /api/sky-card route. */
export function SkyCard({ d, onShared }: { d: SkyCardData; onShared?: () => void }) {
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
    onShared?.();
  }

  async function share() {
    if (!ref.current) return;
    const file = await cardFile(ref.current, d);
    if (!file) return;
    try {
      await navigator.share({ files: [file], title: `Today's sky · ${d.date_label}` });
      setNote(null);
      onShared?.();
    } catch (e) {
      if ((e as Error).name !== "AbortError") setNote("Sharing didn’t work here. Use Download instead.");
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
      <p className="muted" style={{ margin: 0, textAlign: "center", maxWidth: 420, font: "400 13px/1.5 var(--body)" }}>
        Today&apos;s sky for everyone, sized for a phone story. Nothing from your chart is on it. Sharing it adds today&apos;s star.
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
      <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
        {canShare && <button type="button" className="btn-save" onClick={share} disabled={!ready}>Share</button>}
        <button type="button" className={canShare ? "btn-save btn-save-quiet" : "btn-save"} onClick={download} disabled={!ready}>Download</button>
      </div>
      {note && <p role="status" className="muted" style={{ margin: 0, textAlign: "center" }}>{note}</p>}
    </div>
  );
}
