/** The Moon card's headline: an emotional line that sets the feeling of the day
 * and a question that draws you into the reading below.
 * The phase (after Dane Rudhyar's lunation cycle, light growing or shadow
 * growing) sets the feeling; the house the Moon is passing through sets the
 * question it asks of the Self. */
export const PHASE_HEADLINE: Record<string, string> = {
  "New Moon": "In the dark of the Moon, a seed is waiting for your intention",
  "Waxing Crescent": "A thin silver light is calling you forward",
  "First Quarter": "Half in light, half in shadow, the Moon asks you to choose",
  "Waxing Gibbous": "The light is almost whole, and something in you is ripening",
  "Full Moon": "Under the full Moon, nothing stays hidden",
  "Waning Gibbous": "The light pours back out, carrying what you have learned",
  "Last Quarter": "Half the light is leaving, and so is something you have outgrown",
  "Waning Crescent": "In the last sliver of light, your soul asks for stillness",
};

/** The question each house asks of the Self (house number 1-12, either tradition). */
export const HOUSE_QUESTION: Record<number, string> = {
  1: "Who are you becoming?",
  2: "What is truly worth your energy?",
  3: "Which words are waiting to be spoken?",
  4: "Where does your heart feel at home?",
  5: "What would you create if no one were watching?",
  6: "What small rhythm could change everything?",
  7: "Who is mirroring you right now?",
  8: "What are you ready to let transform you?",
  9: "Where is your faith leading you?",
  10: "What is your calling asking of you?",
  11: "Which dream are you meant to share?",
  12: "What is whispering beneath the surface?",
};

export function moonHeadline(phase: string, house?: number): { line: string; question: string | null } | null {
  const line = PHASE_HEADLINE[phase];
  if (!line) return null;
  return { line: `${line}.`, question: house ? HOUSE_QUESTION[house] ?? null : null };
}
