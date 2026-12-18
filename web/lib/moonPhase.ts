/** The eight Moon phases as a cycle of light and shadow (after Dane Rudhyar's
 * lunation cycle). Each phase names what the growing or fading light empowers,
 * and what the shadow side asks you to meet. */
export type PhaseMeaning = { keyword: string; light: string; shadow: string; power: string };

export const PHASE_MEANING: Record<string, PhaseMeaning> = {
  "New Moon": {
    keyword: "Seed",
    light: "A fresh start, felt more than seen.",
    shadow: "Almost all shadow: rest in the dark and listen inward.",
    power: "Set one clear intention. Your power is in beginning quietly.",
  },
  "Waxing Crescent": {
    keyword: "Courage",
    light: "A thin new light, growing every night.",
    shadow: "Old doubts pull you back toward the familiar.",
    power: "Commit to your intention. Your power is in pushing past the first resistance.",
  },
  "First Quarter": {
    keyword: "Action",
    light: "Light and shadow in balance, with the light growing.",
    shadow: "Friction and pressure as old ways meet new ones.",
    power: "Make the decision and take the step. Your power is in choosing under pressure.",
  },
  "Waxing Gibbous": {
    keyword: "Refine",
    light: "Nearly full, light building toward its peak.",
    shadow: "Perfectionism and impatience.",
    power: "Adjust and polish what you started. Your power is in devotion to the details.",
  },
  "Full Moon": {
    keyword: "Illuminate",
    light: "Fully lit: everything shows, feelings run high.",
    shadow: "No shadow left to hide in, so what was hidden is revealed.",
    power: "See clearly and celebrate. Your power is in what is now out in the open.",
  },
  "Waning Gibbous": {
    keyword: "Share",
    light: "Generous light, starting to fade.",
    shadow: "Shadow returns, inviting you to digest what you learned.",
    power: "Teach, share and give thanks. Your power is in passing on what you know.",
  },
  "Last Quarter": {
    keyword: "Release",
    light: "Light and shadow in balance, with the shadow growing.",
    shadow: "The pull to hold on to what has run its course.",
    power: "Let go of what no longer fits. Your power is in clearing space.",
  },
  "Waning Crescent": {
    keyword: "Surrender",
    light: "Only a sliver of light remains.",
    shadow: "Deep shadow: tiredness, dreams and endings.",
    power: "Rest, heal and forgive. Your power is in surrender before the new seed.",
  },
};
