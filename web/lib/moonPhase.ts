/** One-line highlight of the Moon's pull on the Self: the phase (after Dane
 * Rudhyar's lunation cycle, light growing or shadow growing) sets the action,
 * the house the Moon is passing through sets where it lands. */
export const PHASE_PULL: Record<string, string> = {
  "New Moon": "plant one quiet intention for",
  "Waxing Crescent": "take a brave first step toward",
  "First Quarter": "decide and act on",
  "Waxing Gibbous": "refine and polish",
  "Full Moon": "see clearly and celebrate",
  "Waning Gibbous": "share and give thanks for",
  "Last Quarter": "let go of what no longer fits in",
  "Waning Crescent": "rest, heal and forgive around",
};

/** What each house holds, phrased for the Self (house number 1-12, either tradition). */
export const HOUSE_PULL: Record<number, string> = {
  1: "who you are and how you show up",
  2: "what you value and what sustains you",
  3: "the words you speak and the people close by",
  4: "your home, roots and inner foundation",
  5: "your joy, creativity and play",
  6: "your daily rhythm, work and body",
  7: "your partnerships and closest bonds",
  8: "what you share, fear and transform",
  9: "what you believe and where you are headed",
  10: "your calling and how you are seen",
  11: "your friends, community and hopes",
  12: "your inner world, dreams and rest",
};

export function moonPull(phase: string, house?: number): string | null {
  const act = PHASE_PULL[phase];
  if (!act) return null;
  return `The Moon pulls you to ${act} ${house ? HOUSE_PULL[house] : "yourself"}.`;
}
