/** Requests and answers for each AI task. Shared by the browser and the server. */
import { z } from "zod";

const line = (max: number) => z.string().trim().max(max);
const Facts = z.record(z.string(), line(300)).default({});

export const TASKS = {
  /** Correct and score something the learner said or wrote. */
  coach: {
    ask: z.object({ text: line(4000).min(3), task: line(500), typed: z.boolean().default(false), keyPoints: z.array(line(100)).max(8).default([]) }),
    answer: z.strictObject({
      corrected: z.string(),
      fixes: z.array(z.strictObject({ wrong: z.string(), right: z.string(), why: z.string(), topic: z.enum(["articles", "prepositions", "tenses", "agreement", "word-order", "verb-patterns", "nouns", "word-choice", "indian-english"]) })),
      upgrades: z.array(z.strictObject({ from: z.string(), to: z.string(), why: z.string() })),
      scores: z.strictObject({ clarity: z.number(), words: z.number(), grammar: z.number(), structure: z.number() }),
      covered: z.array(z.string()),
      better: z.string(),
      praise: z.string(),
      nextStep: z.string(),
    }),
  },
  /** One turn of a live client conversation. */
  roleplay: {
    ask: z.object({ persona: line(80), scenario: line(80).optional(), facts: Facts, turns: z.array(z.object({ who: z.enum(["client", "you"]), text: line(1500) })).max(40) }),
    answer: z.strictObject({ reply: z.string(), trust: z.number(), mood: z.enum(["warming", "neutral", "cooling"]), tip: z.string(), finished: z.boolean(), outcome: z.enum(["open", "yes", "no"]) }),
  },
  /** The same message for another place or tone. */
  rewrite: {
    ask: z.object({ text: line(3000).min(3), target: z.enum(["instagram", "whatsapp", "email", "pitch", "simple", "warmer", "shorter"]) }),
    answer: z.strictObject({ versions: z.array(z.strictObject({ text: z.string(), note: z.string() })), notice: z.array(z.string()) }),
  },
  /** New practice questions made from the learner's own mistakes. */
  drill: {
    ask: z.object({ mistakes: z.array(z.object({ wrong: line(400), right: line(400), why: line(300) })).min(1).max(8) }),
    answer: z.strictObject({ items: z.array(z.strictObject({ before: z.string(), after: z.string(), options: z.array(z.string()), answer: z.string(), why: z.string() })) }),
  },
  /** Did this listener understand the explanation? */
  explain: {
    ask: z.object({ topic: line(200), listener: line(200), text: line(3000).min(3) }),
    answer: z.strictObject({ score: z.number(), heard: z.string(), confusing: z.array(z.string()), better: z.string(), tip: z.string() }),
  },
  /** A script for the learner's own business. */
  script: {
    ask: z.object({ goal: line(400), steps: z.array(line(200)).max(8), seconds: z.number().min(10).max(180), facts: Facts, wish: line(500).default("") }),
    answer: z.strictObject({ script: z.string(), powerWords: z.array(z.string()), tip: z.string() }),
  },
} as const;
export type TaskName = keyof typeof TASKS;
export type TaskAsk<T extends TaskName> = z.input<(typeof TASKS)[T]["ask"]>;
export type TaskAnswer<T extends TaskName> = z.infer<(typeof TASKS)[T]["answer"]>;
export interface AiStatus { configured: boolean; speech: boolean; provider: string | null; access: boolean; message?: string }
