import { createEmptyCard, fsrs, Rating, type Card, type Grade } from "ts-fsrs";
import { PASS } from "./types";

/** Compact card: enough to rebuild the FSRS state, small enough to keep thousands. */
export interface CardState { due: number; s: number; d: number; reps: number; lapses: number; state: number; steps: number; last: number }

/**
 * No ten-minute steps: a right answer comes back after days and a miss comes back tomorrow. With the
 * short steps on, everything learnt today would be "due" again within minutes, and never stop.
 */
const scheduler = fsrs({ request_retention: 0.9, maximum_interval: 180, enable_fuzz: false, enable_short_term: false });

function toCard(c: CardState): Card {
  const e = createEmptyCard(new Date(c.last));
  return { ...e, due: new Date(c.due), stability: c.s, difficulty: c.d, reps: c.reps, lapses: c.lapses, state: c.state, learning_steps: c.steps, last_review: new Date(c.last), scheduled_days: Math.max(0, Math.round((c.due - c.last) / 864e5)) };
}

/** Right and quick = good. Right but slow = hard. Wrong = again. */
export function gradeFor(score: number, ms: number, kind: string): Grade {
  if (score < PASS) return Rating.Again;
  const slow = { choice: 12000, gap: 12000, type: 18000, order: 30000, fix: 20000, match: 45000, passage: 90000, listen: 12000 }[kind] ?? 25000;
  if (ms > slow) return Rating.Hard;
  return Rating.Good;
}

export function review(cur: CardState | undefined, score: number, ms: number, kind: string, now: number): CardState {
  const card = cur ? toCard(cur) : createEmptyCard(new Date(now));
  const at = Math.max(now, cur?.last ?? 0); // the device clock may have been wrong: time never runs backwards for a card
  const { card: c } = scheduler.next(card, new Date(at), gradeFor(score, ms, kind));
  // A miss always comes back tomorrow, however well you knew it before.
  const due = score < PASS ? Math.min(c.due.getTime(), at + 20 * 36e5) : c.due.getTime();
  return { due, s: round(c.stability), d: round(c.difficulty), reps: c.reps, lapses: c.lapses, state: c.state, steps: c.learning_steps ?? 0, last: at };
}
const round = (n: number) => Math.round(n * 1000) / 1000;

/** Chance (0–1) that you still remember it now. */
export function recall(c: CardState, now: number): number {
  if (!c.s) return 0;
  return scheduler.get_retrievability(toCard(c), new Date(now), false) as number;
}

export type Strength = "new" | "learning" | "growing" | "locked";
/** "Locked in" = you are expected to remember it for three weeks or more. */
export function strength(c: CardState | undefined): Strength {
  if (!c) return "new";
  if (c.s >= 21) return "locked";
  if (c.s >= 4) return "growing";
  return "learning";
}
