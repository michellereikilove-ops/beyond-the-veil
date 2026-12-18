import type { TodayReading } from "@/lib/types";

const PLANET_KEYS = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"];

/** Short sky tags and filter keys saved with a journal entry. */
export function journalTags(r: TodayReading): { tags: string[]; keys: string[] } {
  const top = r.aspects.filter((a) => a.type !== "sky").slice(0, 2);
  const tags = top.map((a) => a.title.replace("your natal ", "").replace("your ", ""));
  const keys = new Set<string>();
  for (const a of top) for (const p of PLANET_KEYS) if (a.title.toLowerCase().includes(p)) keys.add(p);
  if (/new moon/i.test(r.moon.phase)) { tags.push("New Moon"); keys.add("newmoon"); }
  if (/full moon/i.test(r.moon.phase)) { tags.push("Full Moon"); keys.add("fullmoon"); }
  const retro = r.transits.filter((t) => t.retrograde && ["mercury", "venus", "mars"].includes(t.key));
  if (retro.length) { tags.push(`${retro[0].name} ℞`); keys.add("retro"); }
  return { tags, keys: [...keys] };
}
