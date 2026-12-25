/** The rules of one round, as plain data, so the screen only has to show it. */
import { shuffle } from "@/engine/random";
import { PASS, type Exercise, type ExerciseKind, type Result } from "@/engine/types";
import type { SessionSummary } from "./contract";

export interface Told { result: Result; right: boolean; timedOut: boolean; xp: number }
export interface Round {
  phase: "ask" | "told" | "between" | "done";
  /** 0 = the real round. 1 and 2 = misses coming back. Only round 0 counts for the score. */
  round: number;
  items: Exercise[];
  at: number;
  told: Told | null;
  combo: number;
  best: number;
  hearts: number | null;
  /** First tries. */
  total: number;
  right: number;
  points: number;
  xp: number;
  missed: Exercise[];
  /** Misses that still have to be answered right. */
  again: Exercise[];
  /** Question types the learner left out ("I can't speak now"). */
  out: "speaking" | "sound" | null;
}
export const newRound = (items: Exercise[], lives?: number): Round => ({ phase: items.length ? "ask" : "done", round: 0, items, at: 0, told: null, combo: 0, best: 0, hearts: lives ?? null, total: 0, right: 0, points: 0, xp: 0, missed: [], again: [], out: null });

export const MAX_EXTRA_ROUNDS = 2;
const SOUND: ExerciseKind[] = ["listen", "dictation"];

export function answered(s: Round, result: Result, xp: number, timedOut = false): Round {
  if (s.phase !== "ask") return s;
  const ex = s.items[s.at]!, right = result.score >= PASS, told = { result, right, timedOut, xp };
  const again = right ? s.again.filter((x) => x !== ex) : s.again.includes(ex) ? s.again : [...s.again, ex];
  if (s.round > 0) return { ...s, phase: "told", told, out: null, again };
  const combo = right ? s.combo + 1 : 0;
  return { ...s, phase: "told", told, out: null, combo, best: Math.max(s.best, combo), hearts: s.hearts === null ? null : s.hearts - (right ? 0 : 1), total: s.total + 1, right: s.right + (right ? 1 : 0), points: s.points + Math.max(0, result.score), xp: s.xp + xp, missed: right ? s.missed : [...s.missed, ex], again };
}

/** A question that cannot be answered now: drop it, and the ones like it still to come, so we do not ask again. */
export function skipped(s: Round, retry: boolean): Round {
  if (s.phase !== "ask") return s;
  const kind = s.items[s.at]!.kind, like = kind === "say" ? ["say"] : SOUND.includes(kind) ? SOUND : null;
  const gone = (x: Exercise) => (like ? (like as string[]).includes(x.kind) : x === s.items[s.at]);
  const items = s.items.filter((x, i) => i < s.at || !gone(x)), n: Round = { ...s, items, again: s.again.filter((x) => !gone(x)), out: kind === "say" ? "speaking" : like ? "sound" : null };
  return s.at < items.length ? n : endOfRound(n, retry);
}

export function next(s: Round, retry: boolean): Round {
  if (s.phase !== "told") return s;
  if (s.hearts !== null && s.hearts <= 0) return { ...s, phase: "done", told: null };
  return s.at + 1 < s.items.length ? { ...s, phase: "ask", at: s.at + 1, told: null } : endOfRound(s, retry);
}
function endOfRound(s: Round, retry: boolean): Round {
  const more = retry && s.again.length > 0 && s.round < MAX_EXTRA_ROUNDS;
  if (!more) return { ...s, phase: "done", told: null };
  return s.round === 0 ? { ...s, phase: "between", told: null } : secondChance(s);
}
/** Same questions, options in a new order: remembering a position is not knowing a word. */
export function secondChance(s: Round): Round {
  const items = s.again.map((x) => (x.kind === "choice" || x.kind === "listen" ? { ...x, options: shuffle(x.options) } : x));
  return { ...s, phase: "ask", round: s.round + 1, items, again: items, at: 0, told: null };
}
export const summaryOf = (s: Round, ms: number): SessionSummary => ({ total: s.total, right: s.right, score: s.total ? s.points / s.total : 0, xp: s.xp, bestCombo: s.best, ms, missed: s.missed });

/** The right answer as one line of text, for the feedback panel and the list of misses. */
export function rightAnswer(ex: Exercise): string {
  const shown = (o: string) => (o === "–" ? "nothing" : o);
  switch (ex.kind) {
    case "choice": case "listen": return ex.answer;
    case "gap": return shown(ex.answer);
    case "type": return ex.answers.slice(0, 3).join(", or ");
    case "multi": return ex.answers.join(", ");
    case "order": return ex.sentence;
    case "fix": return ex.right;
    case "ladder": return ex.steps.map((x, i) => `${i + 1}. ${x}`).join("  ");
    case "dictation": return ex.say;
    case "say": return ex.text;
    case "stress": return ex.syllables.map((x, i) => (i === ex.stress ? x.toUpperCase() : x)).join("-");
    case "match": return ex.pairs.map((p) => `${p.left} = ${p.right}`).join(", ");
    case "passage": return ex.title;
  }
}
/** A whole sentence worth hearing after the answer, if there is one. */
export function sayAfter(ex: Exercise): string | null {
  switch (ex.kind) {
    case "gap": return `${ex.before}${ex.answer === "–" ? "" : ex.answer}${ex.after}`.replace(/\s{2,}/g, " ");
    case "order": return ex.sentence;
    case "fix": return ex.right;
    case "type": return /_{3,}/.test(ex.question) && !ex.question.includes(" = ") ? ex.question.replace(/_{3,}/, ex.answers[0]!) : ex.answers[0]!;
    case "choice": return ex.answer;
    default: return null;
  }
}
/** What the question was, for the list of misses. */
export function askedFor(ex: Exercise): string {
  switch (ex.kind) {
    case "choice": case "multi": return ex.question;
    case "gap": return `${ex.before}___${ex.after}`;
    case "type": return ex.question;
    case "fix": return ex.wrong;
    case "listen": return ex.options.join(" or ");
    case "stress": return ex.word;
    default: return ex.prompt;
  }
}
