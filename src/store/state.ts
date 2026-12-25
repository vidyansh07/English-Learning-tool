/**
 * The learner's whole progress as one plain object, plus the pure functions that change it.
 * Every field is designed so two devices can be merged without losing or double-counting work
 * (see merge.ts).
 */
import { SKILLS, type Skill } from "@/content/schema";
import type { StoryProfile } from "@/content/slots";
import type { Attempt, Exercise, Mistake, Result } from "@/engine/types";
import { PASS } from "@/engine/types";
import type { CardState } from "@/engine/srs";
import { review } from "@/engine/srs";
import type { Ratings } from "@/engine/rating";
import { rate, overall } from "@/engine/rating";
import { dayOf, type Day } from "@/engine/days";
import { uid } from "@/engine/random";
import type { TalkReport, TalkScores } from "@/engine/speech";

/** Counters for one day on one device. They only go up, so merging takes the larger one. */
export interface DayCount { xp: number; ms: number; items: number; right: number; talks: number; lessons: number; reviews: number; combo: number; games: string[]; /** Time spent speaking. */ talkMs: number; /** Talks of 30 seconds or more without a filler. */ clean: number }
export interface Talk { id: string; at: number; game: string; title: string; text: string; seconds: number; wpm: number; fillersPerMin: number; tired: string[]; missed: string[]; scores: TalkScores; overall: number; ai?: boolean }
export interface LessonDone { stars: 1 | 2 | 3; best: number; plays: number; at: number }
export interface ExamResult { id: string; at: number; overall: number; parts: number[]; scores: TalkScores; ai: boolean; /** Typed answers: the fluency number means nothing. */ written?: boolean; short?: boolean }
export interface Settings {
  /** Speech rate for the model voice, 0.6–1.2. */
  rate: number;
  voice: string | null;
  hindi: boolean;
  sounds: boolean;
  theme: "system" | "light" | "dark";
  dailyMinutes: 5 | 15 | 30 | 60;
  /** Skip speaking or listening for now (on a train, in an office). */
  noMic: boolean;
  noAudio: boolean;
  timers: boolean;
}
export interface Profile extends StoryProfile { onboarded?: boolean; focus?: Skill[]; startLevel?: number }

export interface State {
  v: 1;
  device: string;
  /**
   * When this set of progress began on this device: first visit, reset, or account change. Other tabs
   * join only work of the same age; a newer one replaces theirs, so deleted progress stays deleted.
   * Never leaves the device.
   */
  lineage: number;
  createdAt: number;
  days: Record<Day, Record<string, DayCount>>;
  ratings: Ratings;
  /** Overall rating at the end of each day, for the progress chart. */
  history: Record<Day, number>;
  /** Rating after the placement test: the point the learner is compared with. Empty = 1,000. */
  start: Partial<Record<Skill, number>>;
  /** Ratings to put back if a boss round is lost, left or cut off by a reload. Never leaves the device. */
  trial: Ratings | null;
  /** Highest rank won in a challenge. */
  rank: number;
  cards: Record<string, CardState>;
  attempts: Attempt[];
  tagNames: Record<string, string>;
  talks: Talk[];
  mistakes: Mistake[];
  lessons: Record<string, LessonDone>;
  bosses: Record<string, number>;
  exams: ExamResult[];
  badges: Record<string, number>;
  quests: Record<string, true>;
  saved: Record<string, number>;
  /** Scripts the learner wrote or edited, by blueprint id. */
  scripts: Record<string, { text: string; at: number }>;
  dismissed: Record<string, number>;
  settings: { value: Settings; at: number };
  profile: { value: Profile; at: number };
}

export const DEFAULT_SETTINGS: Settings = { rate: 0.95, voice: null, hindi: true, sounds: true, theme: "system", dailyMinutes: 15, noMic: false, noAudio: false, timers: true };
export const LIMITS = { attempts: 1500, talks: 120, mistakes: 250, exams: 50 };

export function initialState(now = 0, device = "local"): State {
  return { v: 1, device, lineage: now, createdAt: now, days: {}, ratings: {}, history: {}, start: {}, trial: null, rank: 0, cards: {}, attempts: [], tagNames: {}, talks: [], mistakes: [], lessons: {}, bosses: {}, exams: [], badges: {}, quests: {}, saved: {}, scripts: {}, dismissed: {}, settings: { value: DEFAULT_SETTINGS, at: 0 }, profile: { value: {}, at: 0 } };
}

export const EMPTY_DAY: DayCount = { xp: 0, ms: 0, items: 0, right: 0, talks: 0, lessons: 0, reviews: 0, combo: 0, games: [], talkMs: 0, clean: 0 };

function bump(s: State, now: number, add: Partial<DayCount>, game?: string): State["days"] {
  const day = dayOf(now);
  const cur = s.days[day]?.[s.device] ?? EMPTY_DAY;
  const next: DayCount = {
    xp: cur.xp + (add.xp ?? 0), ms: cur.ms + (add.ms ?? 0), items: cur.items + (add.items ?? 0), right: cur.right + (add.right ?? 0),
    talks: cur.talks + (add.talks ?? 0), lessons: cur.lessons + (add.lessons ?? 0), reviews: cur.reviews + (add.reviews ?? 0),
    combo: Math.max(cur.combo, add.combo ?? 0), games: game && !cur.games.includes(game) ? [...cur.games, game] : cur.games,
    talkMs: cur.talkMs + (add.talkMs ?? 0), clean: cur.clean + (add.clean ?? 0),
  };
  return { ...s.days, [day]: { ...s.days[day], [s.device]: next } };
}

/** A day's totals over all devices. */
export function dayTotal(s: Pick<State, "days">, day: Day): DayCount {
  return Object.values(s.days[day] ?? {}).reduce<DayCount>((a, b) => ({ xp: a.xp + b.xp, ms: a.ms + b.ms, items: a.items + b.items, right: a.right + b.right, talks: a.talks + b.talks, lessons: a.lessons + b.lessons, reviews: a.reviews + b.reviews, combo: Math.max(a.combo, b.combo), games: [...new Set([...a.games, ...b.games])], talkMs: a.talkMs + b.talkMs, clean: a.clean + b.clean }), EMPTY_DAY);
}
export const totalXp = (s: Pick<State, "days">) => Object.keys(s.days).reduce((t, d) => t + dayTotal(s, d).xp, 0);
/** Days that count for the streak: any real practice. */
export const activeDays = (s: Pick<State, "days">) => Object.keys(s.days).filter((d) => { const t = dayTotal(s, d); return t.items > 0 || t.talks > 0 || t.lessons > 0; });

/** 10 XP for a right answer, a little more for hard ones and for long combos; 2 XP for an honest miss. */
export function xpFor(score: number, level: number, combo: number): number {
  if (score < PASS) return 2;
  return 8 + level + Math.min(10, Math.floor(combo / 5) * 2);
}

export interface Meta { game: string; now: number; combo?: number; /** Placement tests and boss retries still count, but do not change spaced repetition. */ noCard?: boolean }

export function applyResult(s: State, ex: Exercise, r: Result, meta: Meta): State {
  const { now, game, combo = 0 } = meta;
  const ok = r.score >= PASS;
  const ms = Math.min(r.ms, 120000);
  const attempt: Attempt = { id: uid(), at: now, card: ex.card, tag: ex.tag, skill: ex.skill, kind: ex.kind, game, score: Math.round(r.score * 100) / 100, ms, level: ex.level };
  const known = s.cards[ex.card];
  const ratings = { ...s.ratings, [ex.skill]: rate(s.ratings[ex.skill], ex.level, r.score, now) };
  const m = ok ? null : mistakeFrom(ex, r, now);
  return {
    ...s,
    attempts: [...s.attempts, attempt].slice(-LIMITS.attempts),
    cards: meta.noCard || ex.card.startsWith("num:") ? s.cards : { ...s.cards, [ex.card]: review(known, r.score, ms, ex.kind, now) },
    ratings,
    history: { ...s.history, [dayOf(now)]: overall(ratings) },
    tagNames: s.tagNames[ex.tag] === ex.tagLabel ? s.tagNames : { ...s.tagNames, [ex.tag]: ex.tagLabel },
    mistakes: m ? [...s.mistakes.filter((x) => !(x.wrong === m.wrong && x.right === m.right)), m].slice(-LIMITS.mistakes) : s.mistakes,
    days: bump(s, now, { xp: xpFor(r.score, ex.level, combo), ms, items: 1, right: ok ? 1 : 0, reviews: known && known.due <= now ? 1 : 0, combo }, game),
  };
}

function mistakeFrom(ex: Exercise, r: Result, now: number): Mistake | null {
  const base = { id: uid(), at: now, tag: ex.tag, why: ex.why ?? "", source: "exercise" as const };
  switch (ex.kind) {
    case "choice": return r.given ? { ...base, wrong: `${ex.question} → ${r.given}`, right: `${ex.question} → ${ex.answer}` } : null;
    case "gap": return { ...base, wrong: `${ex.before}${r.given && r.given !== "–" ? r.given : "…"}${ex.after}`, right: `${ex.before}${ex.answer === "–" ? "" : ex.answer}${ex.after}`.replace(/\s{2,}/g, " ") };
    case "fix": return { ...base, wrong: ex.wrong, right: ex.right };
    case "type": return { ...base, wrong: r.given || "(no answer)", right: ex.question.includes("____") ? ex.question.replace("____", ex.answers[0]!) : ex.answers[0]! };
    case "order": return r.given ? { ...base, wrong: r.given, right: ex.sentence } : null;
    default: return null;
  }
}

/** Speaking tasks: worth more XP, and they move the fluency, structure, grammar and words ratings. */
export function applyTalk(s: State, t: { game: string; title: string; text: string; report: TalkReport; level?: number; ai?: boolean; now: number; skill?: Skill }): State {
  const { report: rep, now, level = 3 } = t;
  if (rep.words < 5) return s;
  const talk: Talk = { id: uid(), at: now, game: t.game, title: t.title, text: t.text.slice(0, 1500), seconds: rep.seconds, wpm: rep.wpm, fillersPerMin: rep.fillersPerMin, tired: rep.tired.map((x) => x.word), missed: rep.covered.filter((c) => !c.hit).map((c) => c.label), scores: rep.scores, overall: rep.overall, ai: t.ai };
  const ratings = { ...s.ratings };
  const move = (k: Skill, score: number) => (ratings[k] = rate(ratings[k], level, score / 100, now));
  if (!rep.wpm) move("structure", rep.scores.structure);
  else { move("fluency", rep.scores.fluency); move("structure", rep.scores.structure); }
  move("grammar", rep.scores.grammar);
  if (t.skill && !["fluency", "structure", "grammar"].includes(t.skill)) move(t.skill, rep.overall);
  const attempt: Attempt = { id: talk.id, at: now, card: `talk:${t.game}`, tag: rep.focus.tag, skill: "fluency", kind: "talk", game: t.game, score: rep.overall / 100, ms: rep.seconds * 1000, level };
  const fixes: Mistake[] = rep.corrections.slice(0, 8).map((c) => ({ id: uid(), at: now, wrong: c.wrong, right: c.right, why: c.why, tag: c.tag, source: "talk" }));
  const xp = Math.round(15 + Math.min(45, rep.seconds / 2) * (0.5 + rep.overall / 200));
  return { ...s, ratings, history: { ...s.history, [dayOf(now)]: overall(ratings) }, talks: [...s.talks, talk].slice(-LIMITS.talks), attempts: [...s.attempts, attempt].slice(-LIMITS.attempts), mistakes: [...s.mistakes.filter((m) => !fixes.some((f) => f.wrong === m.wrong)), ...fixes].slice(-LIMITS.mistakes), days: bump(s, now, { xp, ms: rep.seconds * 1000, talks: 1, talkMs: rep.wpm ? rep.seconds * 1000 : 0, clean: rep.wpm > 0 && rep.seconds >= 30 && rep.fillersPerMin === 0 ? 1 : 0 }, t.game) };
}

/** Games that are not made of single exercises (memory flip, word rain…). */
export function applyGame(s: State, g: { game: string; skill: Skill; level: number; score: number; ms: number; xp: number; now: number; tag?: string; tagLabel?: string }): State {
  const ratings = { ...s.ratings, [g.skill]: rate(s.ratings[g.skill], g.level, g.score, g.now) };
  const tag = g.tag ?? `game:${g.game}`;
  return { ...s, ratings, history: { ...s.history, [dayOf(g.now)]: overall(ratings) }, tagNames: g.tagLabel ? { ...s.tagNames, [tag]: g.tagLabel } : s.tagNames, attempts: [...s.attempts, { id: uid(), at: g.now, card: `game:${g.game}`, tag, skill: g.skill, kind: "game" as const, game: g.game, score: g.score, ms: g.ms, level: g.level }].slice(-LIMITS.attempts), days: bump(s, g.now, { xp: Math.min(150, Math.round(g.xp)), ms: Math.min(g.ms, 15 * 60e3), items: 1, right: g.score >= PASS ? 1 : 0 }, g.game) };
}

export function applyLesson(s: State, id: string, score: number, now: number): State {
  const stars = (score >= 0.95 ? 3 : score >= 0.8 ? 2 : 1) as 1 | 2 | 3;
  const old = s.lessons[id];
  return { ...s, lessons: { ...s.lessons, [id]: { stars: Math.max(stars, old?.stars ?? 1) as 1 | 2 | 3, best: Math.max(score, old?.best ?? 0), plays: (old?.plays ?? 0) + 1, at: now } }, days: bump(s, now, { xp: old ? 10 : 25, lessons: 1 }) };
}
/** Twelve answers are too few for small steps, so the test sets each skill directly near its level. */
export function applyPlacement(s: State, level: number, marks: { skill: Skill; right: number; total: number }[], now: number): State {
  if (s.attempts.some((a) => a.game !== "placement") || s.talks.length) return s;
  const base = [880, 880, 940, 990, 1020, 1035][Math.min(5, Math.max(1, Math.round(level)))]!;
  const ratings: Ratings = {};
  for (const k of SKILLS) { const m = marks.find((x) => x.skill === k); ratings[k] = { r: Math.round(base + (m && m.total ? (m.right / m.total - 0.5) * 60 : 0)), n: 0, at: now }; }
  return { ...s, ratings, start: Object.fromEntries(SKILLS.map((k) => [k, ratings[k]!.r])), history: { ...s.history, [dayOf(now)]: overall(ratings) } };
}

/* Boss rounds: "losing costs nothing", and losing earns nothing either. */
export const beginTrial = (s: State): State => ({ ...s, trial: s.trial ?? s.ratings });
/** keep = the round was won. Otherwise every rating goes back to exactly where it was. */
export function endTrial(s: State, keep: boolean, now: number): State {
  if (!s.trial) return s;
  return keep ? { ...s, trial: null } : { ...s, trial: null, ratings: s.trial, history: { ...s.history, [dayOf(now)]: overall(s.trial) } };
}

/** Practice that is not one question or one talk, such as five rounds of learning a script by heart. */
export const addPractice = (s: State, game: string, ms: number, now: number): State => ({ ...s, days: bump(s, now, { ms: Math.min(ms, 30 * 60e3), items: ms >= 20_000 ? 1 : 0, xp: Math.min(30, Math.round(ms / 15_000)) }, game) });

/** The AI coach has read the last talk: replace the app's estimate with the checked scores. */
export function regradeTalk(s: State, text: string, ai: Pick<TalkScores, "clarity" | "words" | "grammar" | "structure">, max = 100): State {
  const i = s.talks.findLastIndex((t) => t.text === text.slice(0, 1500));
  if (i < 0) return s;
  const old = s.talks[i]!, scores: TalkScores = { ...old.scores, ...ai }, parts = old.wpm ? Object.values(scores) : [ai.clarity, ai.words, ai.grammar, ai.structure];
  const talk: Talk = { ...old, ai: true, scores, overall: Math.min(max, Math.round(parts.reduce((a, b) => a + b, 0) / parts.length)) };
  return { ...s, talks: s.talks.map((t, k) => (k === i ? talk : t)) };
}

/** Forget a mistake for good: the time is kept, so another device or tab cannot bring it back. */
export const mistakeKey = (m: { wrong: string; right: string }) => `mistake:${m.wrong}|${m.right}`;
export function dropMistake(s: State, id: string, now: number): State {
  const m = s.mistakes.find((x) => x.id === id);
  return m ? { ...s, mistakes: s.mistakes.filter((x) => x.id !== id), dismissed: { ...s.dismissed, [mistakeKey(m)]: now } } : s;
}

export function addXp(s: State, xp: number, now: number): State { return { ...s, days: bump(s, now, { xp }) }; }
