/** Numbers for the scorecard, worked out from saved progress. */
import counts from "@/content/generated/counts.json";
import { addDays, type Day } from "@/engine/days";
import { SKILLS, type Skill } from "@/content/schema";
import { START_RATING } from "@/engine/rating";
import { strength } from "@/engine/srs";
import { dayTotal, type DayCount, type State } from "@/store/state";

export const dateName = (day: Day) => new Date(`${day}T12:00:00`).toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short" });
export const shortDate = (day: Day) => new Date(`${day}T12:00:00`).toLocaleDateString("en-AU", { day: "numeric", month: "short" });
export const mins = (ms: number) => Math.round(ms / 60e3);

export interface DayFact { day: Day; minutes: number }
export const daysBack = (s: State, today: Day, n: number): DayFact[] => Array.from({ length: n }, (_, i) => { const day = addDays(today, i - n + 1); return { day, minutes: mins(dayTotal(s, day).ms) }; });

/** Where a skill began: the placement test, or the middle of the scale when the test was skipped. */
export const startOf = (s: Pick<State, "start">, k: Skill) => s.start[k] ?? START_RATING;
export const startRating = (s: Pick<State, "start">) => Math.round(SKILLS.reduce((t, k) => t + startOf(s, k), 0) / SKILLS.length);

export interface RatingPoint { day: Day; rating: number; /** The learner's start, before the first round of that day. */ start?: true }
/** The start, then the rating at the end of each day. Days without practice keep the rating of the day before. After a month the line shows the last n days only. */
export function ratingLine(s: State, today: Day, n = 30): RatingPoint[] {
  const known = Object.keys(s.history).filter((d) => d <= today).sort(), first = known[0], window = addDays(today, 1 - n);
  if (!first) return [];
  const out: RatingPoint[] = first >= window ? [{ day: first, rating: startRating(s), start: true }] : [];
  let now = known.filter((d) => d < window).map((d) => s.history[d]!).at(-1) ?? startRating(s);
  for (let d = first >= window ? first : window; d <= today; d = addDays(d, 1)) { now = s.history[d] ?? now; out.push({ day: d, rating: now }); }
  return out;
}

export interface Week { minutes: number; items: number; right: number; talks: number; xp: number; days: number }
export function week(s: State, today: Day, back = 0): Week {
  const t = Array.from({ length: 7 }, (_, i) => dayTotal(s, addDays(today, -i - back * 7))), sum = (f: (d: DayCount) => number) => t.reduce((a, d) => a + f(d), 0);
  return { minutes: mins(sum((d) => d.ms)), items: sum((d) => d.items), right: sum((d) => d.right), talks: sum((d) => d.talks), xp: sum((d) => d.xp), days: t.filter((d) => d.items || d.talks || d.lessons).length };
}

/** Practice clients, scenarios and exam tasks are places to talk, not things to remember. */
const LIBRARY = Object.entries(counts).filter(([k]) => !["personas", "scenarios", "exam", "stories", "rewrites"].includes(k)).reduce((t, [, n]) => t + n, 0);
export interface Memory { learning: number; growing: number; locked: number; met: number; fresh: number }
export function memory(s: State): Memory {
  const m = { learning: 0, growing: 0, locked: 0 };
  for (const c of Object.values(s.cards)) { const k = strength(c); if (k !== "new") m[k]++; }
  const met = new Set(Object.keys(s.cards).map((c) => c.split(":")[0])).size;
  return { ...m, met, fresh: Math.max(0, LIBRARY - met) };
}
