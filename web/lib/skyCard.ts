/** Draws the shareable daily sky card (phone story size, 1080 x 1920) on a canvas.
 * Everything is drawn here, so the picture you see is exactly the file you download or share.
 * Self-contained on purpose: the Sky card tab can be removed without touching any other page. */
import { moonPath } from "@/components/MoonIcon";
import { CONSTELLATIONS } from "@/lib/constellations";
import { PHASE_HEADLINE } from "@/lib/moonPhase";

export interface SkyCardData {
  tradition: "western" | "vedic";
  date: string;
  weekday: string;
  date_label: string;
  moon: { phase: string; sign: string; waxing: boolean; illumination: number; nakshatra?: string };
  sun_sign: string;
  word: string;
  energy: string;
  highlight: { title: string; glyph: string; kind: "Fusion" | "Flow" | "Tension" } | null;
  retrogrades: string[];
  quote: { text: string; author: string; source: string };
}

export const CARD_W = 1080;
export const CARD_H = 1920;

const C = {
  bg: "#070d1a", deep: "#060b16", gold: "#e2b65c", goldLight: "#f3d48f", cream: "#f2ece0",
  soft: "#b8c3cd", muted: "#9fb0bf", teal: "#8fd6d2",
};
const DISPLAY = '"Cormorant Garamond", Georgia, serif';
const BODY = "Inter, system-ui, sans-serif";

/** Load the app's fonts before drawing, so the canvas uses them and not a fallback. */
export async function loadCardFonts() {
  if (typeof document === "undefined" || !document.fonts) return;
  await Promise.all([
    document.fonts.load(`600 100px ${DISPLAY}`),
    document.fonts.load(`italic 500 100px ${DISPLAY}`),
    document.fonts.load(`500 100px ${DISPLAY}`),
    document.fonts.load(`600 40px ${BODY}`),
    document.fonts.load(`500 40px ${BODY}`),
  ]).catch(() => undefined);
}

/** A small repeatable random generator, so a day's stars are the same every time. */
function seeded(seed: string) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

function spaced(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, spacing: number) {
  // Letter-spaced text centred on x (canvas letterSpacing is not everywhere yet).
  const chars = [...text];
  const widths = chars.map((c) => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
  let cx = x - total / 2;
  const align = ctx.textAlign;
  ctx.textAlign = "left";
  chars.forEach((c, i) => { ctx.fillText(c, cx, y); cx += widths[i] + spacing; });
  ctx.textAlign = align;
  return total;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = w; } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function listOf(names: string[]) {
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} & ${names[names.length - 1]}`;
}

function star4(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  // The four-point star from the logo.
  const k = r * 0.18;
  ctx.beginPath();
  ctx.moveTo(x, y - r); ctx.lineTo(x + k, y - k); ctx.lineTo(x + r, y); ctx.lineTo(x + k, y + k);
  ctx.lineTo(x, y + r); ctx.lineTo(x - k, y + k); ctx.lineTo(x - r, y); ctx.lineTo(x - k, y - k);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function background(ctx: CanvasRenderingContext2D, seed: string) {
  ctx.fillStyle = C.deep;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  const glow = (x: number, y: number, r: number, col: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, "rgba(7,13,26,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CARD_W, CARD_H);
  };
  glow(CARD_W / 2, 640, 900, "rgba(52,128,140,.38)");
  glow(120, 1600, 800, "rgba(28,70,110,.45)");
  glow(1000, 1250, 600, "rgba(28,70,110,.25)");

  const rand = seeded(seed);
  for (let i = 0; i < 230; i++) {
    const x = rand() * CARD_W, y = rand() * CARD_H, r = rand() < 0.88 ? 0.8 + rand() * 1.4 : 2 + rand() * 1.6;
    const tint = rand();
    ctx.fillStyle = tint < 0.6 ? "rgba(255,255,255,.85)" : tint < 0.82 ? "rgba(243,227,184,.85)" : "rgba(180,220,230,.8)";
    ctx.globalAlpha = 0.35 + rand() * 0.6;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // A few gold four-point stars, kept to the edges so they never sit on the words.
  for (let i = 0; i < 6; i++) {
    const x = i % 2 ? 95 + rand() * 50 : 935 + rand() * 50;
    star4(ctx, x, 340 + rand() * 520, 8 + rand() * 8, "rgba(243,212,143,.55)");
  }
}

function frame(ctx: CanvasRenderingContext2D) {
  ctx.strokeStyle = "rgba(226,182,92,.45)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(44, 44, CARD_W - 88, CARD_H - 88, 36); ctx.stroke();
  ctx.strokeStyle = "rgba(226,182,92,.18)";
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(60, 60, CARD_W - 120, CARD_H - 120, 28); ctx.stroke();
}

function logo(ctx: CanvasRenderingContext2D, y: number) {
  ctx.fillStyle = C.gold;
  ctx.textBaseline = "alphabetic";
  ctx.font = `600 54px ${DISPLAY}`;
  const left = "BEYOND", right = "VEIL";
  const sp = 11;
  const measure = (t: string) => [...t].reduce((a, c) => a + ctx.measureText(c).width + sp, -sp);
  const wl = measure(left), wr = measure(right);
  ctx.font = `italic 500 54px ${DISPLAY}`;
  const wm = ctx.measureText("the").width + 6;
  const starW = 46;
  const total = starW + wl + wm + wr;
  let x = CARD_W / 2 - total / 2;
  star4(ctx, x + 16, y - 18, 18, C.goldLight);
  x += starW;
  ctx.font = `600 54px ${DISPLAY}`;
  spaced(ctx, left, x + wl / 2, y, sp); x += wl + 3;
  ctx.font = `italic 500 54px ${DISPLAY}`;
  ctx.textAlign = "left"; ctx.fillText("the", x, y); x += wm - 3;
  ctx.font = `600 54px ${DISPLAY}`;
  spaced(ctx, right, x + wr / 2, y, sp);
  ctx.textAlign = "center";
}

function moon(ctx: CanvasRenderingContext2D, d: SkyCardData, cx: number, cy: number, r: number) {
  // Constellation of the Moon's sign behind it.
  const c = CONSTELLATIONS[d.moon.sign];
  if (c) {
    const size = r * 4.3;
    const ox = cx - size / 2, oy = cy - size / 2, s = size / 100;
    ctx.save();
    ctx.globalAlpha = 0.6;
    ctx.strokeStyle = C.teal; ctx.lineWidth = 2.2; ctx.lineCap = "round";
    for (const [i, j] of c.lines) {
      ctx.beginPath();
      ctx.moveTo(ox + c.stars[i][0] * s, oy + c.stars[i][1] * s);
      ctx.lineTo(ox + c.stars[j][0] * s, oy + c.stars[j][1] * s);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.95;
    ctx.shadowColor = C.teal; ctx.shadowBlur = 14;
    ctx.fillStyle = "#e9f6f5";
    for (const [x, y, sr] of c.stars) { ctx.beginPath(); ctx.arc(ox + x * s, oy + y * s, sr * 2.6, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  // Halo rings (sacred-geometry nod).
  ctx.strokeStyle = "rgba(226,182,92,.22)"; ctx.lineWidth = 1.5;
  for (const k of [1.32, 1.5]) { ctx.beginPath(); ctx.arc(cx, cy, r * k, 0, Math.PI * 2); ctx.stroke(); }

  // The Moon at today's phase (paths are in a 60 x 60 box, radius 26).
  const s = r / 26;
  ctx.save();
  ctx.translate(cx - 30 * s, cy - 30 * s);
  ctx.scale(s, s);
  ctx.shadowColor = "rgba(243,227,184,.55)"; ctx.shadowBlur = 50 / s * 1.2;
  ctx.fillStyle = "#13223a";
  ctx.beginPath(); ctx.arc(30, 30, 26, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(243,227,184,.3)"; ctx.lineWidth = 0.4; ctx.stroke();
  const lit = ctx.createRadialGradient(24, 21, 0, 24, 21, 40);
  lit.addColorStop(0, "#fbf2d6"); lit.addColorStop(1, "#e9d6a4");
  ctx.fillStyle = lit;
  ctx.shadowColor = "rgba(243,227,184,.6)"; ctx.shadowBlur = 20;
  ctx.fill(new Path2D(moonPath(d.moon.illumination, d.moon.waxing)));
  ctx.restore();
}

/** Draw the whole card. The canvas should be CARD_W x CARD_H. */
export function drawSkyCard(canvas: HTMLCanvasElement, d: SkyCardData) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  ctx.textAlign = "center";
  background(ctx, `${d.date}-${d.tradition}`);
  frame(ctx);

  logo(ctx, 170);
  ctx.fillStyle = C.teal;
  ctx.font = `600 24px ${BODY}`;
  spaced(ctx, "TODAY'S SKY", CARD_W / 2, 222, 8);

  ctx.fillStyle = C.gold;
  ctx.font = `600 30px ${BODY}`;
  spaced(ctx, `${d.weekday} · ${d.date_label}`.toUpperCase(), CARD_W / 2, 300, 5);

  moon(ctx, d, CARD_W / 2, 585, 205);

  // Phase and sign.
  let y = 960;
  ctx.fillStyle = C.cream;
  const phase = d.moon.phase.endsWith("Moon") ? d.moon.phase : `${d.moon.phase} Moon`;
  const title = `${phase} in ${d.moon.sign}`;
  let ts = 66;
  ctx.font = `600 ${ts}px ${DISPLAY}`;
  while (ts > 44 && ctx.measureText(title).width > 880) { ts -= 2; ctx.font = `600 ${ts}px ${DISPLAY}`; }
  ctx.fillText(title, CARD_W / 2, y);
  if (d.moon.nakshatra) {
    y += 46;
    ctx.fillStyle = C.teal; ctx.font = `500 30px ${BODY}`;
    ctx.fillText(`Nakshatra ${d.moon.nakshatra}`, CARD_W / 2, y);
  }
  const head = PHASE_HEADLINE[d.moon.phase];
  if (head) {
    y += 64;
    ctx.fillStyle = C.goldLight; ctx.font = `italic 500 40px ${DISPLAY}`;
    for (const line of wrap(ctx, `${head}.`, 820)) { ctx.fillText(line, CARD_W / 2, y); y += 50; }
    y -= 50;
  }

  // The Word.
  y += 150;
  ctx.save();
  ctx.shadowColor = "rgba(226,182,92,.6)"; ctx.shadowBlur = 40;
  ctx.fillStyle = C.goldLight;
  let size = 132;
  ctx.font = `600 ${size}px ${DISPLAY}`;
  const spacing = 22;
  while (size > 70 && [...d.word].reduce((a, c) => a + ctx.measureText(c).width + spacing, 0) > 880) {
    size -= 6; ctx.font = `600 ${size}px ${DISPLAY}`;
  }
  spaced(ctx, d.word, CARD_W / 2, y, spacing);
  ctx.restore();
  // Thin gold rule with a star.
  y += 52;
  ctx.strokeStyle = "rgba(226,182,92,.55)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(CARD_W / 2 - 200, y); ctx.lineTo(CARD_W / 2 - 26, y); ctx.moveTo(CARD_W / 2 + 26, y); ctx.lineTo(CARD_W / 2 + 200, y); ctx.stroke();
  star4(ctx, CARD_W / 2, y, 12, C.gold);

  // The quote sits at the bottom of the card; the day's energy fills the space above it,
  // getting a little smaller on days with a long quote so nothing ever overlaps.
  ctx.font = `italic 500 46px ${DISPLAY}`;
  const qLines = wrap(ctx, `“${d.quote.text}”`, 820);
  const qTop = 1720 - qLines.length * 58 - 40;
  const notes = [d.highlight?.title, `Sun in ${d.sun_sign}`,
    d.retrogrades.length ? `${listOf(d.retrogrades)} retrograde` : null].filter(Boolean) as string[];
  const top = y + 82;
  let fs = 42, eLines: string[] = [], nLines: string[] = [];
  for (; fs >= 30; fs -= 2) {
    ctx.font = `500 ${fs}px ${DISPLAY}`;
    eLines = wrap(ctx, d.energy, 840);
    ctx.font = `500 ${Math.round(fs * 0.64)}px ${BODY}`;
    nLines = wrap(ctx, notes.join("  ·  "), 860);
    const bottom = top + (eLines.length - 1) * fs * 1.33 + 20 + nLines.length * fs * 0.95;
    if (bottom <= qTop - 60) break;
  }
  y = top;
  ctx.fillStyle = C.cream; ctx.font = `500 ${fs}px ${DISPLAY}`;
  for (const line of eLines) { ctx.fillText(line, CARD_W / 2, y); y += fs * 1.33; }
  y += 20 - fs * 1.33 + fs * 0.95;
  ctx.fillStyle = C.teal; ctx.font = `500 ${Math.round(fs * 0.64)}px ${BODY}`;
  for (const line of nLines) { ctx.fillText(line, CARD_W / 2, y); y += fs * 0.95; }

  let qy = qTop + 46;
  ctx.fillStyle = C.goldLight; ctx.font = `italic 500 46px ${DISPLAY}`;
  for (const line of qLines) { ctx.fillText(line, CARD_W / 2, qy); qy += 58; }
  ctx.fillStyle = C.soft; ctx.font = `500 28px ${BODY}`;
  ctx.fillText(`— ${d.quote.author}`, CARD_W / 2, qy + 6);

  // Footer.
  ctx.fillStyle = C.muted; ctx.font = `600 22px ${BODY}`;
  spaced(ctx, "BEYOND THE VEIL  ·  THE SKY FOR EVERYONE", CARD_W / 2, 1812, 5);
}

/** The card as a PNG file, ready to download or share. */
export function cardFile(canvas: HTMLCanvasElement, d: SkyCardData): Promise<File | null> {
  return new Promise((resolve) => {
    canvas.toBlob((b) => resolve(b ? new File([b], `beyond-the-veil-sky-${d.date}.png`, { type: "image/png" }) : null), "image/png");
  });
}
