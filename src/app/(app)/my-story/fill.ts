import type { Slot } from "@/content/schema";
import { fillSlots, SLOT_INFO, type StoryProfile } from "@/content/slots";
import { readyFacts } from "@/engine/facts/checks";

export interface Segment { text: string; slot?: Slot; /** An example, because there is no answer yet, or the answer does not fit the sentence. */ sample?: boolean; /** There is an answer, but it needs the learner first. */ waiting?: boolean }
/** The filled script in pieces, so your own facts can be shown in colour. Same words as fillSlots(script, readyFacts(profile)). */
export function segments(script: string, profile: StoryProfile): Segment[] {
  const out: Segment[] = [], facts = readyFacts(profile);
  let at = 0;
  for (const m of script.matchAll(/\{([a-z]+)\}/g)) {
    const slot = m[1] as Slot;
    if (!SLOT_INFO[slot]) continue;
    if (m.index > at) out.push({ text: script.slice(at, m.index) });
    const before = script.slice(0, m.index);
    out.push({ text: fillSlots(before + m[0], facts).slice(fillSlots(before, facts).length), slot, sample: !facts[slot], waiting: !facts[slot] && Boolean(profile[slot]?.trim()) });
    at = m.index + m[0].length;
  }
  if (at < script.length) out.push({ text: script.slice(at) });
  return out;
}
const slotsOf = (parts: Segment[]) => [...new Set(parts.map((p) => p.slot!))];
export const missingSlots = (parts: Segment[]) => slotsOf(parts.filter((p) => p.sample && !p.waiting));
export const blockedSlots = (parts: Segment[]) => slotsOf(parts.filter((p) => p.waiting));
/** Speaking time at a calm 135 words a minute. */
export const secondsFor = (text: string) => Math.max(5, Math.round((text.trim().split(/\s+/).filter(Boolean).length / 135) * 60 / 5) * 5);
