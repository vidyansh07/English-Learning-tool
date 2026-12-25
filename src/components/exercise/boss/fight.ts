/** The rules of a boss round: twelve right answers win the client, three misses end the meeting. */
import type { Maker } from "@/engine/makers";
import type { Filter } from "@/engine/session";
import type { Exercise, ExerciseKind } from "@/engine/types";
import { fairSession } from "../fair";

export const TRUST = 12, HEARTS = 3, SECONDS = 25;
/** Kinds you can answer in 25 seconds without sound or a microphone. */
const FAST: ExerciseKind[] = ["choice", "gap", "fix", "type", "order", "multi", "ladder", "stress"];

export function bossQuestions(makers: Maker[], filter: Filter = {}): Exercise[] {
  const quick = (x: { kind: ExerciseKind }) => FAST.includes(x.kind), fast = makers.filter(quick), want = TRUST + HEARTS + 1;
  const list = fairSession(fast, { count: want, filter, levelShift: 1, review: 0.2, weak: 0.2 }, quick);
  if (list.length >= want) return list;
  const have = new Set(list.map((x) => x.card));
  return [...list, ...fairSession(fast.filter((m) => !have.has(m.card)), { count: want - list.length, levelShift: 1 }, (x) => quick(x) && !have.has(x.card))];
}
