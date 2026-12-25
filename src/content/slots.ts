/**
 * Blueprint slots. Each slot has a fixed grammatical shape so any learner's answer
 * still makes a correct sentence. Keep `shape` in sync with the My Story form.
 */
import type { Slot } from "./schema.ts";

export interface SlotInfo { label: string; shape: string; sample: string; ask: string }

export const SLOT_INFO: Record<Slot, SlotInfo> = {
  name: { label: "Your name", shape: "first name", sample: "Sam", ask: "What should clients call you?" },
  role: { label: "Your role", shape: "noun phrase WITH an article, after \"I'm\"", sample: "the founder", ask: "I'm … (for example: the founder, a product designer)" },
  business: { label: "Business name", shape: "proper name, no article", sample: "Brightdesk", ask: "What is your business called?" },
  city: { label: "City", shape: "city name, after \"in\"", sample: "Melbourne", ask: "Which city do you work in?" },
  service: { label: "What you offer", shape: "plural or uncountable noun phrase, no article, after \"we build\"", sample: "AI assistants and marketing systems", ask: "We build … (for example: AI assistants and websites)" },
  audience: { label: "Who you help", shape: "plural noun phrase, no article, after \"for\" or \"we help\"", sample: "small service businesses", ask: "We help … (for example: small clinics)" },
  problem: { label: "The problem you solve", shape: "noun phrase, no article, after \"they struggle with\"", sample: "slow replies to new enquiries", ask: "They struggle with … (for example: slow replies)" },
  project: { label: "Your best project", shape: "singular noun phrase WITH a/an, after \"we built\"", sample: "an AI booking assistant", ask: "We built … (for example: an AI booking assistant)" },
  solution: { label: "What it does", shape: "present-tense verb phrase, after \"it\"", sample: "answers every enquiry in under a minute", ask: "It … (for example: answers every enquiry in a minute)" },
  result: { label: "Your best result", shape: "noun phrase that includes a number, after \"the result was\"", sample: "38% more booked calls in eight weeks", ask: "The result was … (use a real number)" },
  stack: { label: "How you built it", shape: "plain list of things, after \"we used\"", sample: "a chat model, their calendar and a simple dashboard", ask: "We used … (plain words, no jargon)" },
  price: { label: "Your price", shape: "amount with period if any, after \"it costs\"", sample: "$2,400 a month", ask: "It costs … (for example: $2,400 a month)" },
  vision: { label: "Your vision", shape: "base verb phrase, after \"we want to\"", sample: "make every small business as responsive as a big one", ask: "In five years, we want to …" },
  client: { label: "A client's first name", shape: "first name", sample: "Priya", ask: "Name of a client you want to practise with" },
};

export type StoryProfile = Partial<Record<Slot, string>>;

const SLOT_RE = /\{([a-z]+)\}/g;

export function slotsIn(text: string): string[] {
  return [...text.matchAll(SLOT_RE)].map((m) => m[1]!);
}

/** Fill {slots} from the learner's story, falling back to the sample answer. */
export function fillSlots(text: string, profile: StoryProfile = {}): string {
  return text.replace(SLOT_RE, (whole, key: string, offset: number) => {
    const info = SLOT_INFO[key as Slot];
    if (!info) return whole;
    const value = profile[key as Slot]?.trim().replace(/[.\s]+$/, "") || info.sample;
    const before = text.slice(0, offset);
    const startsSentence = /(^|[.!?]["')]?\s+|\n\s*)$/.test(before);
    return startsSentence ? value.charAt(0).toUpperCase() + value.slice(1) : value;
  });
}
