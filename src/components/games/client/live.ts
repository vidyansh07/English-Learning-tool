/** Helpers for a live AI call. */
import type { Blueprint, Scenario, Stage } from "@/content/schema";
import { fillSlots, SLOT_INFO, type StoryProfile } from "@/content/slots";
import type { Slot } from "@/content/schema";
import type { Spoken } from "@/components/talk/TalkBox";
import { wordCount } from "@/engine/text";
import type { Mood } from "@/components/art/Animal";
import type { TaskAnswer } from "@/lib/ai-types";

export type Outcome = TaskAnswer<"roleplay">["outcome"];
export interface LiveLine { who: "client" | "you"; text: string; /** The coach's note about this line. */ tip?: string; spoken?: Spoken }
export interface LiveCall { lines: LiveLine[]; trust: number; outcome: Outcome }

export const LIVE_START = 50;
/** The server accepts 40 lines; we stop before that so the client can say goodbye. */
export const MAX_YOURS = 18;
export const liveFace = (mood: TaskAnswer<"roleplay">["mood"], trust: number): Mood => (mood === "warming" ? (trust >= 80 ? "wow" : "happy") : mood === "cooling" ? "oops" : "calm");

/** What the client may know about the learner: only filled-in My Story answers. */
export function factsFrom(me: StoryProfile): Record<string, string> {
  return Object.fromEntries((Object.keys(SLOT_INFO) as Slot[]).filter((k) => k !== "client" && me[k]?.trim()).map((k) => [SLOT_INFO[k].label, me[k]!.trim().slice(0, 300)]));
}

/** Where a call usually is after so many answers, when no scenario sets the stage. */
const FLOW: Stage[] = ["intro", "discovery", "explain", "money", "closing"];
export const stageAt = (yours: number, sc?: Scenario): Stage => sc?.stage ?? FLOW[Math.min(FLOW.length - 1, Math.floor(yours / 1.5))]!;

export interface Starter { label: string; purpose: string; text: string }
/** Sentence starters from spoken blueprints for this part of the talk, the right step first. */
export function startersFor(blueprints: Blueprint[], stage: Stage, domain: string, yours: number, me: StoryProfile): Starter[] {
  const fits = blueprints.filter((b) => b.stage === stage && !["email", "whatsapp"].includes(b.channel));
  const near = [...fits].sort((a, b) => score(b) - score(a));
  function score(b: Blueprint) { return (b.domain === domain ? 2 : b.domain === "general" ? 1 : 0) + (b.channel === "call" ? 0.5 : 0); }
  const out: Starter[] = [], seen = new Set<string>();
  for (const step of [0, 1, 2]) for (const b of near.slice(0, 4)) {
    const x = b.steps[(yours + step) % b.steps.length]!, text = fillSlots(x.starter, me);
    if (!seen.has(text)) { seen.add(text); out.push({ label: x.label, purpose: x.purpose, text }); }
  }
  return out;
}

/** All of the learner's lines as one answer, so one scorecard covers the whole call. */
export function wholeAnswer(lines: LiveLine[]): Spoken {
  const mine = lines.filter((l) => l.who === "you" && l.spoken), voice = mine.filter((l) => !l.spoken!.typed);
  const text = mine.map((l) => (/[.!?]$/.test(l.text) ? l.text : `${l.text}.`)).join(" ");
  if (!voice.length) return { text, seconds: mine.reduce((n, l) => n + l.spoken!.seconds, 0) || 1, typed: true };
  // Typed lines count at a normal speaking pace, so they do not change the speed score.
  const seconds = mine.reduce((n, l) => n + (l.spoken!.typed ? (wordCount(l.text) / 130) * 60 : l.spoken!.seconds), 0);
  const counted = voice.filter((l) => l.spoken!.pauses !== undefined);
  return { text, seconds, pauses: counted.length ? counted.reduce((n, l) => n + l.spoken!.pauses!, 0) : undefined, typed: false };
}
