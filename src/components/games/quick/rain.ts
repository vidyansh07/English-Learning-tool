import type { WordEntry } from "@/content/schema";
import type { Learner } from "@/engine/session";
import { sample, shuffle, type Rng } from "@/engine/random";
import { ratingOf, targetLevel } from "@/engine/rating";

export type DropKind = "twin" | "other" | "opposite";
export interface RainRound { target: WordEntry; drops: { text: string; kind: DropKind }[] }
export const LIVES = 3;
/** Playing time with the clock on, and number of target words with the clock off. */
export const RAIN_SECONDS = 75;
export const CALM_ROUNDS = 6;
const MAX = 14;

/** Seconds a word needs to reach the ground (or to fade away in calm mode). Shorter with every target word. */
export const fallSeconds = (round: number, calm: boolean, timers: boolean) => (!timers ? 16 : calm ? Math.max(7, 10.5 - round * 0.5) : Math.max(4.4, 8 - round * 0.6));

export function rainRounds(words: WordEntry[], who: Learner, rng: Rng, count = 16): RainRound[] {
  const level = targetLevel(ratingOf(who.ratings, "words")), short = (x: string) => x.length <= MAX;
  const rank = (w: WordEntry) => rng() + (w.replaces.some((r) => who.weakTags.includes(`tired:${r}`)) ? 0.35 : 0) - Math.max(0, w.level - level - 1) * 0.4;
  const best = words.filter((w) => w.synonyms.filter((s) => short(s.word)).length >= 3 && w.distractors.filter(short).length >= 3).map((w) => [rank(w), w] as const).sort((a, b) => b[0] - a[0]).slice(0, count);
  return shuffle(best, rng).map(([, w], i) => {
    const twins = sample(w.synonyms.map((s) => s.word).filter(short), 3 + (i > 2 && rng() < 0.5 ? 1 : 0), rng), opposites = i ? sample(w.antonyms.filter(short), i > 2 ? 2 : 1, rng) : [];
    const others = sample(w.distractors.filter(short), 4 - Math.min(2, opposites.length), rng);
    const drops = shuffle([...twins.map((text) => ({ text, kind: "twin" as const })), ...others.map((text) => ({ text, kind: "other" as const })), ...opposites.map((text) => ({ text, kind: "opposite" as const }))], rng);
    // Start with something to catch on the first word, so the idea is clear at once.
    if (!i) { const k = drops.findIndex((d) => d.kind === "twin"); [drops[0], drops[k]] = [drops[k]!, drops[0]!]; }
    return { target: w, drops };
  });
}
export interface RainTally { caught: number; slips: number; seconds: number; full: boolean; /** Per target word: what was caught and missed. */ words: { entry: WordEntry; caught: string[]; missed: string[]; wrong: string[] }[] }
/** Share of good catches, a little less if the round ended early. */
export function rainScore(t: RainTally, target = RAIN_SECONDS): number {
  if (!t.caught) return 0;
  return (t.caught / (t.caught + t.slips)) * (0.75 + 0.25 * (t.full ? 1 : Math.min(1, t.seconds / target)));
}
