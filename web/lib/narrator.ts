"use client";

/**
 * The narrator: one soft, natural female voice (Kat, 2026-12-19), made by the chart engine
 * (engine/bv_engine/voice.py). The story is spoken in short passages; the next passage is
 * fetched while the current one plays, so listening starts within a few seconds.
 */
type Passage = { id: string; chars: number };

export class Narration {
  private audio = new Audio();
  private passages: Passage[] = [];
  private urls = new Map<number, Promise<string>>();
  private index = 0;
  private done = 0; // characters already spoken
  private total = 1;
  private stopped = false;
  private paused = false;

  constructor(
    private text: string,
    private on: { progress: (p: number) => void; end: () => void; loading: (l: boolean) => void; error: (msg: string) => void },
  ) {
    this.audio.preload = "auto";
    this.audio.addEventListener("timeupdate", () => {
      const p = this.passages[this.index];
      const d = this.audio.duration;
      if (!p || !d || !isFinite(d)) return;
      this.on.progress(Math.min(1, (this.done + p.chars * (this.audio.currentTime / d)) / this.total));
    });
    this.audio.addEventListener("ended", () => {
      this.done += this.passages[this.index]?.chars ?? 0;
      this.index += 1;
      if (this.index < this.passages.length) void this.playCurrent();
      else { this.on.progress(1); this.on.end(); }
    });
  }

  /** Starts from the beginning. */
  async start() {
    this.on.loading(true);
    try {
      const r = await fetch("/api/voice", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: this.text }),
      });
      if (!r.ok) throw new Error(`voice ${r.status}`);
      this.passages = (await r.json()).passages as Passage[];
      this.total = Math.max(1, this.passages.reduce((n, p) => n + p.chars, 0));
      if (!this.stopped && this.passages.length) await this.playCurrent();
    } catch {
      this.fail();
    }
  }

  pause() { this.paused = true; this.audio.pause(); }

  resume() {
    this.paused = false;
    if (this.audio.src) void this.audio.play().catch(() => this.fail());
  }

  stop() {
    this.stopped = true;
    this.audio.pause();
    for (const u of this.urls.values()) u.then(URL.revokeObjectURL, () => {});
    this.urls.clear();
  }

  private url(i: number): Promise<string> {
    let u = this.urls.get(i);
    if (!u) {
      u = fetch(`/api/voice/${this.passages[i].id}.mp3`).then((r) => {
        if (!r.ok) throw new Error(`voice ${r.status}`);
        return r.blob();
      }).then((b) => URL.createObjectURL(b));
      u.catch(() => {});
      this.urls.set(i, u);
    }
    return u;
  }

  private async playCurrent() {
    const i = this.index;
    this.on.loading(true);
    try {
      const src = await this.url(i);
      if (this.stopped || i !== this.index) return;
      this.audio.src = src;
      this.on.loading(false);
      if (!this.paused) await this.audio.play();
      if (i + 1 < this.passages.length) void this.url(i + 1); // ready before this one ends
    } catch {
      this.fail();
    }
  }

  private fail() {
    if (this.stopped) return;
    this.on.loading(false);
    this.on.error("The narrator couldn’t start. Please try again in a moment.");
  }
}
