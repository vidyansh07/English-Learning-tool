/** Chooses which exercises to show: due reviews, weak points, then new material at the right level. */
import type { PackName, Skill } from "@/content/schema";
import type { Maker } from "./makers";
import type { Exercise, ExerciseKind } from "./types";
import type { CardState } from "./srs";
import { shuffle, type Rng } from "./random";
import { ratingOf, targetLevel, type Ratings } from "./rating";

export interface Filter { skills?: Skill[]; tags?: string[]; kinds?: ExerciseKind[]; stages?: string[]; sources?: string[]; /** Card endings, e.g. ":ant" for opposites only. */ facets?: string[] }
export interface SessionSpec {
  count: number;
  filter?: Filter;
  /** Share of the session for due reviews and for weak points; the rest is new. */
  review?: number;
  weak?: number;
  /** Only cards that are due (the review deck). */
  dueOnly?: boolean;
  /** Push difficulty up or down (boss battles use +1). */
  levelShift?: number;
}
export interface Learner {
  cards: Record<string, CardState>;
  ratings: Ratings;
  weakTags: string[];
  now: number;
  /** The learner cannot speak / listen right now. */
  noMic?: boolean;
  noAudio?: boolean;
}

export const MIC_KINDS: ExerciseKind[] = ["say"];
export const AUDIO_KINDS: ExerciseKind[] = ["listen", "dictation"];

export function matches(m: Maker, f: Filter = {}): boolean {
  if (f.skills && !f.skills.includes(m.skill)) return false;
  if (f.kinds && !f.kinds.includes(m.kind)) return false;
  if (f.stages && !(m.stage && f.stages.includes(m.stage))) return false;
  if (f.sources && !f.sources.some((s) => m.source === s || m.source.startsWith(`${s}-`))) return false;
  if (f.facets && !f.facets.some((x) => m.card.endsWith(x))) return false;
  if (f.tags && !f.tags.some((t) => m.tags.includes(t))) return false;
  return true;
}

export function buildSession(makers: Maker[], spec: SessionSpec, who: Learner, rng: Rng): Exercise[] {
  // Many items waiting: refresh more and learn less that is new, so the pile gets smaller again.
  const waiting = Object.values(who.cards).filter((c) => c.due <= who.now).length;
  const { count, review = waiting > 20 ? 0.7 : 0.4, weak = waiting > 20 ? 0.15 : 0.3, levelShift = 0 } = spec;
  const usable = makers.filter((m) => matches(m, spec.filter) && !(who.noMic && MIC_KINDS.includes(m.kind)) && !(who.noAudio && AUDIO_KINDS.includes(m.kind)));
  const chosen: Maker[] = [];
  const cards = new Set<string>(), sources = new Map<string, number>();
  const kindCount = new Map<string, number>();
  // Keep a mixed session mixed: no single exercise type may fill it, unless that is all there is.
  const cap = new Set(usable.map((m) => m.kind)).size > 2 ? Math.ceil(count * 0.45) : count;
  const take = (list: Maker[], n: number, perSource = 1, perKind = cap) => {
    let taken = 0;
    for (const m of list) {
      if (taken >= n || chosen.length >= count) break;
      if (cards.has(m.card) || (sources.get(m.source) ?? 0) >= perSource || (kindCount.get(m.kind) ?? 0) >= perKind) continue;
      chosen.push(m); cards.add(m.card);
      sources.set(m.source, (sources.get(m.source) ?? 0) + 1);
      kindCount.set(m.kind, (kindCount.get(m.kind) ?? 0) + 1);
      taken++;
    }
  };

  const due = usable.filter((m) => (who.cards[m.card]?.due ?? Infinity) <= who.now).sort((a, b) => who.cards[a.card]!.due - who.cards[b.card]!.due);
  if (spec.dueOnly) { take(due, count, 2); return arrange(chosen, rng).map((m) => m.make(rng)); }
  // Among equally due cards, vary the exercise type.
  take(shuffle(due.slice(0, count * 4), rng), Math.round(count * review), 3);

  const closeness = (m: Maker) => Math.abs(m.level - Math.min(5, Math.max(1, targetLevel(ratingOf(who.ratings, m.skill)) + levelShift))) + rng() * 1.2;
  const near = (list: Maker[]) => list.map((m) => [closeness(m), m] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  if (who.weakTags.length) take(near(usable.filter((m) => m.tags.some((t) => who.weakTags.includes(t)))), Math.round(count * weak));

  const fresh = near(usable.filter((m) => !who.cards[m.card]));
  // Interleave skills: mixed practice is harder in the moment but sticks better.
  const bySkill = new Map<Skill, Maker[]>();
  for (const m of fresh) (bySkill.get(m.skill) ?? bySkill.set(m.skill, []).get(m.skill)!).push(m);
  const lanes = shuffle([...bySkill.values()], rng);
  const mixed: Maker[] = [];
  for (let i = 0; mixed.length < count * 3 && lanes.some((l) => l[i]); i++) for (const l of lanes) if (l[i]) mixed.push(l[i]!);
  take(mixed, count);
  // Small pools: allow several questions from one source, then already-seen cards.
  if (chosen.length < count) take(fresh, count, 99, count);
  if (chosen.length < count) take(near(usable), count, 99, count);
  return arrange(chosen, rng).map((m) => m.make(rng));
}

/** Avoid the same sticking point or exercise type twice in a row when there is a choice. */
function arrange(list: Maker[], rng: Rng): Maker[] {
  const left = shuffle(list, rng), out: Maker[] = [];
  while (left.length) {
    const prev = out.at(-1);
    const i = prev ? left.findIndex((m) => m.tags[0] !== prev.tags[0] && m.kind !== prev.kind) : 0;
    const j = i >= 0 ? i : Math.max(0, left.findIndex((m) => m.kind !== prev!.kind));
    out.push(...left.splice(j, 1));
  }
  // Start easy: an early win makes it easier to keep going.
  const easy = out.findIndex((m) => m.level <= 2 && m.kind !== "say");
  if (easy > 0 && easy < 4) out.unshift(...out.splice(easy, 1));
  return out;
}

export const CORE_PACKS = ["words", "upgrades", "pairs", "grammar", "passages", "jargon", "blueprints", "hooks", "phrases", "trends", "sounds", "stress", "aussie"] as const satisfies readonly PackName[];
