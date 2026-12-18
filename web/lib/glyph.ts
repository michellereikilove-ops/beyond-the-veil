/** Force text (not emoji) presentation for astrological symbols, so signs and
 * planets draw in the app's own gold line style on every device. */
export function glyph(s: string): string {
  return s.replace(/([\u2600-\u26ff\u2190-\u21ff])(?!\ufe0e)/g, "$1\ufe0e");
}

export const SIGN_GLYPH: Record<string, string> = {
  Aries: "♈", Taurus: "♉", Gemini: "♊", Cancer: "♋", Leo: "♌", Virgo: "♍",
  Libra: "♎", Scorpio: "♏", Sagittarius: "♐", Capricorn: "♑", Aquarius: "♒", Pisces: "♓",
};
