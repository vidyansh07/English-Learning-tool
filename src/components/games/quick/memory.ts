import type { JargonEntry, WordEntry } from "@/content/schema";
import type { Learner } from "@/engine/session";
import { pick, shuffle, type Rng } from "@/engine/random";
import { ratingOf, targetLevel } from "@/engine/rating";

export type MemoryMode = "twins" | "opposites" | "terms" | "hindi";
export interface Pair { id: string; a: string; b: string; /** Shown when the pair is found. */ note: string; meaning: string; hindi: string; saveId?: string }
export interface CardFace { key: string; pair: number; text: string; side: "a" | "b" }

/** Longest side that still reads well on a card, by board size. */
const FIT = { 6: 13, 8: 10 } as const;
const PLAIN_MAX = 80;
const low = (s: string) => s.toLowerCase();

/** Every word that could be argued to belong to this word. Two pairs on one board never share one. */
const family = (w: WordEntry) => [w.word, ...w.replaces, ...w.synonyms.map((s) => s.word), ...w.antonyms, ...(w.ladder ?? [])].map(low);

function wordPairs(words: WordEntry[], mode: "twins" | "opposites" | "hindi", n: 6 | 8, who: Learner, rng: Rng): Pair[] {
  const max = FIT[n], level = targetLevel(ratingOf(who.ratings, "words")), out: Pair[] = [], taken = new Set<string>();
  const short = (x: string) => x.length <= max;
  const rank = (w: WordEntry) => rng() + (w.replaces.some((r) => who.weakTags.includes(`tired:${r}`)) ? 0.6 : 0) - Math.max(0, w.level - level - 1) * 0.4;
  const order = words.filter((w) => short(w.word)).map((w) => [rank(w), w] as const).sort((a, b) => b[0] - a[0]);
  for (const [, w] of order) {
    if (out.length === n) break;
    const fam = family(w);
    if (fam.some((x) => taken.has(x)) || out.some((p) => p.b === w.hindi)) continue;
    let b: string, note: string;
    if (mode === "twins") { const list = w.synonyms.filter((s) => short(s.word)); if (!list.length) continue; const s = pick(list, rng); b = s.word; note = s.nuance; }
    else if (mode === "opposites") { const list = w.antonyms.filter(short); if (!list.length) continue; b = pick(list, rng); note = w.meaning; }
    else { if (w.hindi.length > (n === 6 ? 18 : 14)) continue; b = w.hindi; note = w.meaning; }
    fam.forEach((x) => taken.add(x));
    out.push({ id: w.id, a: w.word, b, note, meaning: w.meaning, hindi: w.hindi, saveId: w.id });
  }
  return out;
}

function termPairs(jargon: JargonEntry[], n: number, rng: Rng): Pair[] {
  const out: Pair[] = [], perTopic = new Map<string, number>();
  for (const j of shuffle(jargon.filter((x) => x.plain.length <= PLAIN_MAX && x.term.length <= 22), rng)) {
    if (out.length === n) break;
    if ((perTopic.get(j.category) ?? 0) >= 2) continue; // terms from one topic can sound alike
    perTopic.set(j.category, (perTopic.get(j.category) ?? 0) + 1);
    out.push({ id: j.id, a: j.term.replace(/\s*\(.+\)$/, ""), b: j.plain, note: j.analogy, meaning: j.plain, hindi: j.hindi });
  }
  return out;
}

export function memoryPairs(lib: { words: WordEntry[]; jargon: JargonEntry[] }, mode: MemoryMode, n: 6 | 8, who: Learner, rng: Rng): Pair[] {
  return mode === "terms" ? termPairs(lib.jargon, n, rng) : wordPairs(lib.words, mode, n, who, rng);
}
export function deal(pairs: Pair[], rng: Rng): CardFace[] {
  return shuffle(pairs.flatMap((p, i): CardFace[] => [{ key: `${i}a`, pair: i, text: p.a, side: "a" }, { key: `${i}b`, pair: i, text: p.b, side: "b" }]), rng);
}

/** Moves a focused person needs. (Perfect memory needs about 1.6 moves a pair; guessing needs far more.) */
export const parFor = (pairs: number) => Math.round(pairs * 2.05);
/** Full marks at par, 0.8 at about 40% over, and never below 0.4: the board always gets cleared. */
export const memoryScore = (moves: number, pairs: number) => Math.min(1, Math.max(0.4, 1 - (0.5 * (moves - parFor(pairs))) / parFor(pairs)));
export const memoryStars = (score: number) => (score >= 1 ? 3 : score >= 0.8 ? 2 : 1);
