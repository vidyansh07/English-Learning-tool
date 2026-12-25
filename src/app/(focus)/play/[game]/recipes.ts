/** Which questions each round gets. */
import type { Skill } from "@/content/schema";
import { SKILLS } from "@/content/schema";
import { coachFor } from "@/engine/coaches";
import type { Game } from "@/engine/games";
import type { Maker } from "@/engine/makers";
import { ratingOf, SKILL_INFO, type Ratings } from "@/engine/rating";
import { matches } from "@/engine/session";
import type { Exercise } from "@/engine/types";
import { fairSession } from "@/components/exercise/fair";

/** Rounds that are not in the game list. */
export const SPECIAL = {
  daily: { title: "Daily mix", coach: "platy" },
  review: { title: "Review", coach: "platy" },
  fix: { title: "Fix one thing", coach: "quill" },
  skill: { title: "Skill practice", coach: "kooka" },
} as const;
export type SpecialId = keyof typeof SPECIAL;
export const isSpecial = (id: string): id is SpecialId => Object.hasOwn(SPECIAL, id);

export const DAILY_COUNT: Record<number, number> = { 5: 10, 15: 14, 30: 20, 60: 26 };
const MAKE_IT: Maker["kind"][] = ["type", "order", "dictation", "say"];
const isSkill = (x: string | undefined): x is Skill => (SKILLS as readonly string[]).includes(x ?? "");

/** Questions for a game, narrowed by ?tag= or ?skill= when there are enough of them. `narrowed` is false when we had to fall back. */
export function gameRound(makers: Maker[], g: Game, tag?: string, skill?: string): { list: Exercise[]; narrowed: boolean } {
  const count = g.count ?? 10, enough = Math.min(4, count);
  const wanted = (m: Maker) => (!tag || m.tags.includes(tag)) && (!isSkill(skill) || m.skill === skill);
  if (tag || isSkill(skill)) {
    const mine = makers.filter(wanted);
    let list = fairSession(mine, { count, filter: g.filter });
    // From Memory only has word questions. For another skill, any question where you make the answer yourself trains the same thing.
    if (list.length < enough && g.id === "type-it") list = fairSession(mine, { count, filter: { kinds: MAKE_IT } });
    if (list.length >= enough) return { list, narrowed: true };
  }
  return { list: g.id === "survival" ? climb(makers, g) : fairSession(makers, { count, filter: g.filter }), narrowed: !tag && !isSkill(skill) };
}
/** Last Life: ten questions at a time, each step harder than the one before. */
function climb(makers: Maker[], g: Game): Exercise[] {
  const out: Exercise[] = [], used = new Set<string>(), step = 10;
  for (let i = 0; i * step < (g.count ?? 40); i++) {
    const list = fairSession(makers.filter((m) => !used.has(m.card)), { count: step, filter: g.filter, levelShift: i - 1, review: 0, weak: 0.2 }, (x) => !used.has(x.card));
    list.forEach((x) => used.add(x.card));
    out.push(...list.sort((a, b) => a.level - b.level));
  }
  return out;
}
/** Eight questions on one sticking point. If there are only a few, widen to its group. */
export function fixRound(makers: Maker[], tag: string): Exercise[] {
  // "num:lakh" is one type of number drill; the makers only know "num", so build one question to see what each of them asks.
  if (tag.startsWith("num:")) return fairSession(makers.filter((m) => m.tags[0] === "num" && m.make(Math.random).tag === tag), { count: 8 });
  const mine = makers.filter((m) => m.tags.includes(tag));
  const list = fairSession(mine, { count: 8, review: 0.5, weak: 0 });
  if (list.length >= 4 || !mine[0]) return list;
  const have = new Set(list.map((x) => x.card)), wide = mine[0].tags.slice(1);
  return [...list, ...fairSession(makers.filter((m) => !have.has(m.card) && m.tags.some((t) => wide.includes(t))), { count: 8 - list.length, weak: 0 })];
}
/** A stand-in game for /play/skill?skill=…, so it can share the intro and the player. */
export function skillGame(asked: string | undefined, ratings: Ratings): Game & { skill: Skill } {
  const skill = isSkill(asked) ? asked : [...SKILLS].sort((a, b) => ratingOf(ratings, a) - ratingOf(ratings, b))[0]!;
  const info = SKILL_INFO[skill];
  return { id: "skill", title: info.name, blurb: info.about, how: "Ten questions on this skill only, at your level.", group: "quick", skill, coach: coachFor(skill).id, minutes: 4, type: "queue", filter: { skills: [skill] }, count: 10 };
}
export const usable = (makers: Maker[], tag: string) => makers.some((m) => matches(m, { tags: [tag.startsWith("num:") ? "num" : tag] }));

/** Only paths inside this app: one slash first, and no characters that a browser would turn into another address. */
export const safePath = (p: string | null | undefined) => (p && /^\/(?!\/)[\w\-./?=&#%:]*$/.test(p) ? p : null);
