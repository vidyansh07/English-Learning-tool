import type { Skill, Stage } from "@/content/schema";
export type { Skill, Stage };

export type Level = number; // 1 (easy) … 5 (hard)

interface ExBase {
  /** Unique within a session. */
  id: string;
  /** Spaced-repetition key. Same knowledge = same card, even when the exercise looks different. */
  card: string;
  skill: Skill;
  /** The exact sticking point this tests, e.g. "g-articles-sound" or "tired:good". */
  tag: string;
  tagLabel: string;
  level: Level;
  /** Short instruction, e.g. "Pick the stronger word". */
  prompt: string;
  /** Shown after answering. */
  why?: string;
  /** Hindi meaning of the right answer, shown only after answering (before, it would give the answer away). */
  hindiAfter?: string;
  /** Where to read more. */
  more?: { href: string; label: string };
}

export type Exercise =
  | (ExBase & { kind: "choice"; question: string; options: string[]; answer: string; hindi?: string })
  | (ExBase & { kind: "gap"; before: string; after: string; options: string[]; answer: string })
  | (ExBase & { kind: "type"; question: string; answers: string[]; hint: string })
  | (ExBase & { kind: "multi"; question: string; options: string[]; answers: string[] })
  | (ExBase & { kind: "order"; sentence: string; words: string[] })
  | (ExBase & { kind: "fix"; wrong: string; right: string; badPart: string; goodPart: string })
  | (ExBase & { kind: "match"; pairs: { left: string; right: string }[] })
  | (ExBase & { kind: "ladder"; steps: string[] })
  | (ExBase & { kind: "listen"; say: string; options: string[]; answer: string })
  | (ExBase & { kind: "dictation"; say: string })
  | (ExBase & { kind: "say"; text: string; focus?: string; tip?: string })
  | (ExBase & { kind: "stress"; word: string; syllables: string[]; stress: number; sentence: string })
  | (ExBase & { kind: "passage"; title: string; parts: PassagePart[] });

export type PassagePart = { text: string } | { answer: string; reason: string };
export type ExerciseKind = Exercise["kind"];
export type ExerciseOf<K extends ExerciseKind> = Extract<Exercise, { kind: K }>;

export interface Result {
  /** 0–1. 1 = fully right. */
  score: number;
  ms: number;
  /** What the learner answered, when it helps the mistakes notebook. */
  given?: string;
}
/** An answer counts as right at or above this score. */
export const PASS = 0.8;

export interface Attempt {
  id: string;
  at: number;
  card: string;
  tag: string;
  skill: Skill;
  kind: ExerciseKind | "talk" | "game";
  game: string;
  score: number;
  ms: number;
  level: Level;
}

export interface Mistake {
  id: string;
  at: number;
  /** What the learner said or picked, and the better version. */
  wrong: string;
  right: string;
  why: string;
  tag: string;
  source: "exercise" | "talk" | "ai";
}
