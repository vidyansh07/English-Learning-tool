/** Checks for My Story answers. Each answer must fit into a sentence, so the shape matters more than the style. */
import { SLOTS, type Slot } from "@/content/schema";
import type { StoryProfile } from "@/content/slots";
import { checkGrammar } from "@/engine/grammar-check";
import { ideaFor, LEAD_IN, RULES, safe, stop, type Hint } from "./rules";
import { countPlurals, dollars, smallWords, spellNames, tidy } from "./shapes";
export { tidy, type Hint };

/** The sentence each answer lives in. `lead` comes before the answer, `tail` after it. */
export const FRAMES: Record<Slot, { lead: string; tail: string }> = {
  name: { lead: "Hi, I'm ", tail: ". Good to meet you." },
  role: { lead: "I'm ", tail: " of the business." },
  business: { lead: "My business is called ", tail: "." },
  city: { lead: "We're based in ", tail: "." },
  client: { lead: "Hi ", tail: ", thanks for making time today." },
  service: { lead: "We build ", tail: "." },
  audience: { lead: "We help ", tail: "." },
  problem: { lead: "They struggle with ", tail: "." },
  price: { lead: "It costs ", tail: "." },
  project: { lead: "Last year, we built ", tail: "." },
  solution: { lead: "It ", tail: "." },
  result: { lead: "The result was ", tail: "." },
  stack: { lead: "To build it, we used ", tail: "." },
  vision: { lead: "In five years, we want to ", tail: "." },
};
/** "the founder of the business", but "a designer" or "the head of sales" alone. */
export const tailFor = (slot: Slot, value: string) => (slot === "role" && !/^(the \S+|one of the \S+)$/i.test(tidy(value) || "the founder") ? "." : FRAMES[slot].tail);
export const sentenceFor = (slot: Slot, value: string) => `${FRAMES[slot].lead}${tidy(value)}${tailFor(slot, value)}`;

const EMPTY = /^(no|none|nil|n\/?a|na|idk|i don'?t (know|have)( any| it| one)?( yet)?|don'?t (know|have)( yet)?|not (yet|sure|now)|nothing|later|-+|\?+)$/i;
/** The first thing that breaks the sentence, or null. */
function problemIn(slot: Slot, v: string): Hint | null {
  if (/[\u0900-\u097F]/.test(v)) return stop("Write this one in English letters, because you will say it in English.");
  if (EMPTY.test(v)) return stop("Nothing to add yet? Leave this empty, and the script keeps its example.");
  const start = LEAD_IN[slot]?.exec(v)?.[0];
  if (start && start.length < v.length) return safe(`Leave out "${start.trim()}". It is already in the sentence.`, v.slice(start.length));
  const named = slot === "business" ? v : spellNames(v);
  if (named !== v) { const w = named.split(" ").find((x, i) => x !== v.split(" ")[i])!.replace(/[^\w']/g, ""); return safe(`Write it like this: ${w}.`, named); }
  return RULES[slot]?.(v, v.split(" ")[0]!.toLowerCase()) ?? (["name", "client", "city", "business"].includes(slot) ? null : wordsIn(slot, v));
}
/** Slips inside the answer that can happen in any of them. */
function wordsIn(slot: Slot, v: string): Hint | null {
  const priced = slot === "price" ? v : dollars(v), small = smallWords(v), many = slot === "price" ? v : countPlurals(v, slot === "project");
  if (priced !== v) return safe("Write amounts like this: $5,000.", priced);
  if (small !== v) return safe("A small word is missing or wrong.", small);
  if (many !== v) return safe(slot === "project" ? "Check the small words: one thing needs \"a\", and more than one needs -s." : "More than one? Then the word ends in -s.", many);
  // The offline grammar check reads the finished sentence, but only talks about the learner's own words.
  const c = checkGrammar(sentenceFor(slot, v)).find((x) => v.includes(x.wrong) || x.wrong.includes(v));
  return c ? (v.includes(c.wrong) ? safe(c.why, v.replace(c.wrong, c.right)) : stop(c.why)) : null;
}

/** Repair step by step while the repairs are safe. `steps` holds everything that was wrong on the way. */
function walk(slot: Slot, raw: string): { ready: string | null; steps: Hint[] } {
  const steps: Hint[] = [];
  let v = tidy(raw);
  while (v && steps.length < 9) {
    const h = problemIn(slot, v);
    if (!h) return { ready: v, steps };
    steps.push(h);
    if (!h.safe || !h.fix || h.fix === v) break;
    v = tidy(h.fix);
  }
  return { ready: null, steps };
}
/** The answer as it goes into scripts: safe repairs done. Null = it would break the sentence, so scripts keep the example. */
export const readyAnswer = (slot: Slot, raw: string): string | null => walk(slot, raw).ready;
/** What to tell the learner about an answer. One tap on a fix always gives an answer that fits. */
export function hintsFor(slot: Slot, raw: string): Hint[] {
  const { ready, steps } = walk(slot, raw), last = steps.at(-1);
  if (ready && !last) { const idea = ideaFor(slot, ready); return idea ? [idea] : []; }
  if (!last) return [];
  if (!ready) return [{ text: last.text, fix: (last.fix && readyAnswer(slot, last.fix)) || undefined }];
  return [{ text: [...new Set(steps.map((x) => x.text))].slice(0, 2).join(" "), fix: ready, safe: true }];
}

const done = new WeakMap<object, StoryProfile>();
/**
 * Only the facts that fit their sentence. Use this instead of the raw profile wherever facts go into scripts or
 * questions: fillSlots(text, readyFacts(profile)). The same profile always gives the same object, so it is cheap in render.
 */
export function readyFacts(profile: StoryProfile): StoryProfile {
  const old = done.get(profile);
  if (old) return old;
  const out: StoryProfile = {};
  for (const slot of SLOTS) { const v = typeof profile[slot] === "string" ? readyAnswer(slot, profile[slot]!) : null; if (v) out[slot] = v; }
  done.set(profile, out);
  return out;
}
/** Answers that need the learner: typed, but not ready for a script. */
export const openFixes = (profile: StoryProfile, slots: readonly Slot[] = SLOTS): Slot[] => slots.filter((k) => profile[k]?.trim() && !readyFacts(profile)[k]);
