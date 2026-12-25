import { SKILLS } from "@/content/schema";
import type { Skill, Level } from "./types";

export const START_RATING = 1000;
/** Rating of an exercise by level 1–5. */
export const itemRating = (level: Level) => 650 + 150 * Math.min(5, Math.max(1, level));

export interface SkillRating { r: number; n: number; at: number }
export type Ratings = Partial<Record<Skill, SkillRating>>;

export const ratingOf = (ratings: Ratings, s: Skill) => ratings[s]?.r ?? START_RATING;
export const expected = (user: number, item: number) => 1 / (1 + 10 ** ((item - user) / 400));

/** Fast moves while we learn your level, slower once we know it. */
const kFactor = (n: number) => (n < 20 ? 32 : n < 100 ? 20 : 12);

export function rate(cur: SkillRating | undefined, level: Level, score: number, now: number): SkillRating {
  const c = cur ?? { r: START_RATING, n: 0, at: 0 };
  const delta = kFactor(c.n) * (Math.min(1, Math.max(0, score)) - expected(c.r, itemRating(level)));
  return { r: Math.max(400, Math.round((c.r + delta) * 10) / 10), n: c.n + 1, at: now };
}

/** The average over all eight skills, so one strong skill cannot hide a weak one. */
export function overall(ratings: Ratings): number {
  return Math.round(SKILLS.reduce((s, k) => s + ratingOf(ratings, k), 0) / SKILLS.length);
}

/** The level that gives roughly a 70–80% success rate: hard enough to learn, easy enough to keep going. */
export function targetLevel(rating: number): Level {
  return Math.min(5, Math.max(1, Math.round((rating - 170 - 650) / 150)));
}

export interface Rank { index: number; name: string; min: number; line: string }
export const RANKS: Rank[] = [
  { index: 0, name: "Starter", min: 0, line: "You are building your base." },
  { index: 1, name: "Speaker", min: 1050, line: "You can hold a client's attention." },
  { index: 2, name: "Explainer", min: 1150, line: "You make hard things sound simple." },
  { index: 3, name: "Persuader", min: 1260, line: "Your words change minds." },
  { index: 4, name: "Closer", min: 1370, line: "You finish calls with a clear yes or a clear no." },
  { index: 5, name: "Rainmaker", min: 1480, line: "You speak and the work follows." },
];
/** The rank your rating has reached. You only hold it after winning its challenge. */
export const reachedRank = (rating: number) => RANKS.filter((r) => rating >= r.min).at(-1)!;
export const nextRank = (held: number): Rank | undefined => RANKS[held + 1];
export function rankProgress(rating: number, held: number): number {
  const from = RANKS[held]!, to = RANKS[held + 1];
  if (!to) return 1;
  const base = held === 0 ? 900 : from.min;
  return Math.min(1, Math.max(0, (rating - base) / (to.min - base)));
}

export const SKILL_INFO: Record<Skill, { name: string; short: string; /** Inside a sentence: "Your main block is …". */ block: string; about: string }> = {
  articles: { name: "A, an, the", short: "a / an / the", block: "a, an and the", about: "The small words that make you sound careful." },
  grammar: { name: "Grammar", short: "Grammar", block: "grammar", about: "Tenses, prepositions and word order." },
  words: { name: "Better words", short: "Words", block: "finding better words", about: "Strong adjectives, synonyms and opposites." },
  structure: { name: "Clear structure", short: "Structure", block: "putting ideas in order", about: "Start, explain, conclude and close in order." },
  simplify: { name: "Simple tech talk", short: "Simplify", block: "simple tech talk", about: "Turning jargon into words any client knows." },
  money: { name: "Money talk", short: "Money", block: "money talk", about: "Revenue, profit, prices and big numbers." },
  fluency: { name: "Smooth speaking", short: "Fluency", block: "smooth speaking", about: "Fewer fillers, a steady pace, finished sentences." },
  accent: { name: "Clear accent", short: "Accent", block: "sounds and listening", about: "Sounds, stress and listening, Australian style." },
};
