"use client";

/** Narrator presets. Until a cloud voice is chosen (Google Chirp 3 HD or ElevenLabs), each
 * narrator is the device's own speech voice with its own pace and pitch. */
export interface Narrator { id: string; name: string; desc: string; rate: number; pitch: number }

export const NARRATORS: Narrator[] = [
  { id: "selene", name: "Selene", desc: "Soft and warm", rate: 0.86, pitch: 1.0 },
  { id: "aurora", name: "Aurora", desc: "Bright and clear", rate: 0.95, pitch: 1.12 },
  { id: "nyx", name: "Nyx", desc: "Low and calm", rate: 0.8, pitch: 0.86 },
];

const KEY = "bv-narrator";
const VOICE_KEY = "bv-voice";
// Soft female voices that ship with common devices, best first.
const PREFERRED = /(samantha|ava|allison|serena|victoria|karen|moira|tessa|zira|aria|jenny|libby|sonia|natasha|google uk english female|google us english|female)/i;

export function getNarrator(): Narrator {
  const id = typeof window !== "undefined" ? localStorage.getItem(KEY) : null;
  return NARRATORS.find((n) => n.id === id) ?? NARRATORS[0];
}

export function setNarrator(id: string) { localStorage.setItem(KEY, id); }

export function getVoiceName(): string | null { return localStorage.getItem(VOICE_KEY); }

export function setVoiceName(name: string | null) {
  if (name) localStorage.setItem(VOICE_KEY, name); else localStorage.removeItem(VOICE_KEY);
}

export function englishVoices(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  return window.speechSynthesis.getVoices().filter((v) => v.lang.startsWith("en"));
}

export function pickVoice(): SpeechSynthesisVoice | null {
  const voices = englishVoices();
  const chosen = getVoiceName();
  return voices.find((v) => v.name === chosen) ?? voices.find((v) => PREFERRED.test(v.name)) ?? voices[0] ?? null;
}

/** An utterance in the chosen narrator's voice. */
export function narrate(text: string, narrator: Narrator = getNarrator()): SpeechSynthesisUtterance {
  const u = new SpeechSynthesisUtterance(text);
  const v = pickVoice();
  if (v) u.voice = v;
  u.rate = narrator.rate;
  u.pitch = narrator.pitch;
  return u;
}

export function preview(narrator: Narrator) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(narrate(`Hello. I'm ${narrator.name}. Breathe in, and let's read your sky together.`, narrator));
}
