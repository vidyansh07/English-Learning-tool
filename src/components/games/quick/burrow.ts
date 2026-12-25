import type { WordEntry } from "@/content/schema";
import { dayOf, daysBetween, type Day } from "@/engine/days";
import { pick, seeded, shuffle, type Rng } from "@/engine/random";

export type Mark = "right" | "near" | "no";
export const TRIES = 6;
const FIRST_DAY: Day = "2026-01-01";

/** Colours for one guess. A letter is marked "near" only as often as it is still left in the word. */
export function markGuess(guess: string, word: string): Mark[] {
  const left = new Map<string, number>();
  const marks: Mark[] = [...guess].map((c, i) => { if (c === word[i]) return "right"; left.set(word[i]!, (left.get(word[i]!) ?? 0) + 1); return "no"; });
  [...guess].forEach((c, i) => { const n = left.get(c) ?? 0; if (marks[i] === "no" && n > 0) { marks[i] = "near"; left.set(c, n - 1); } });
  return marks;
}
/** The best news about each letter so far, for the keyboard. */
export function letterMarks(guesses: string[], word: string): Record<string, Mark> {
  const rank = { no: 0, near: 1, right: 2 }, out: Record<string, Mark> = {};
  for (const g of guesses) markGuess(g, word).forEach((m, i) => { const c = g[i]!; if (!out[c] || rank[m] > rank[out[c]!]) out[c] = m; });
  return out;
}

/** Single words of five to seven plain letters. */
export const burrowWords = (words: WordEntry[], length?: number) => words.filter((w) => /^[a-z]+$/.test(w.word) && (length ? w.word.length === length : w.word.length >= 5 && w.word.length <= 7));
/** Same word for everyone on the same date, and no repeat until the whole list has had its day. */
export function dailyWord(words: WordEntry[], day: Day): WordEntry {
  const list = burrowWords(words).sort((a, b) => (a.id < b.id ? -1 : 1)), n = list.length, d = Math.max(0, daysBetween(FIRST_DAY, day));
  return shuffle(list, seeded(`burrow:${Math.floor(d / n)}`))[d % n]!;
}
export function freeWord(words: WordEntry[], length: number | undefined, not: string[], rng: Rng): WordEntry {
  const list = burrowWords(words, length), fresh = list.filter((w) => !not.includes(w.id));
  return pick(fresh.length ? fresh : list, rng);
}
/** Finding it at all is a pass; fewer tries is better. A miss still counts the letters you placed. */
export function burrowScore(guesses: string[], word: string): number {
  if (guesses.at(-1) === word) return [1, 1, 1, 0.95, 0.9, 0.85][guesses.length - 1] ?? 0.85;
  const best = Math.max(0, ...guesses.map((g) => markGuess(g, word).filter((m) => m === "right").length));
  return 0.2 + (0.4 * best) / word.length;
}

/* Today's word is kept on this device, so a reload does not give six new tries. */
const KEY = "kooka-burrow";
export interface DailyPlay { day: Day; id: string; guesses: string[] }
export function readDaily(now = Date.now()): DailyPlay | null {
  try { const d = JSON.parse(localStorage.getItem(KEY) ?? "null") as DailyPlay | null; return d && d.day === dayOf(now) && Array.isArray(d.guesses) ? d : null; } catch { return null; }
}
export function writeDaily(d: DailyPlay): void { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* playing on is fine */ } }
