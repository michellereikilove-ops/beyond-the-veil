/** The eight Moon phases as a cycle of light and shadow (after Dane Rudhyar's
 * lunation cycle). `move` turns the phase's balance of light and shadow into
 * one Power Move, aimed at the area of life (house) the Moon is lighting. */
export const PHASE_MOVE: Record<string, (area: string) => string> = {
  "New Moon": (area) =>
    `The sky is almost all shadow, the dark soil where seeds begin. Rest, listen inward and plant one quiet intention for ${area}.`,
  "Waxing Crescent": (area) =>
    `A thin new light is growing while old doubts still pull at you from the shadow. Commit to your intention for ${area} and take the first small step anyway.`,
  "First Quarter": (area) =>
    `Light and shadow stand in balance, with the light gaining, so friction is part of growing. Make the decision and act on it in ${area}; choosing under pressure is your power.`,
  "Waxing Gibbous": (area) =>
    `The light is almost full and the shadow is shrinking, which can stir impatience. Refine and polish what you have started in ${area} instead of starting over.`,
  "Full Moon": (area) =>
    `Full light leaves nothing to hide in the shadow, so what was hidden is revealed. See ${area} clearly, celebrate how far you have come, and release what the light shows you.`,
  "Waning Gibbous": (area) =>
    `The light begins to soften as the shadow returns to help you digest. Share what you have learned about ${area}, and give thanks for it.`,
  "Last Quarter": (area) =>
    `Light and shadow stand in balance again, now with the shadow growing. Let go of what no longer fits in ${area}; clearing space is your power.`,
  "Waning Crescent": (area) =>
    `Only a sliver of light remains in a deepening shadow. Rest, heal and forgive around ${area}, so you are ready for the next new seed.`,
};
