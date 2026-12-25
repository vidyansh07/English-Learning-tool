/** Join two copies of the same learner's progress. Order does not matter and repeating it changes nothing. */
import { overall } from "@/engine/rating";
import { LIMITS, mistakeKey, type DayCount, type State } from "./state";

type Dict<T> = Record<string, T>;
function mergeBy<T>(a: Dict<T>, b: Dict<T>, choose: (x: T, y: T) => T): Dict<T> {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = k in out ? choose(out[k]!, v) : v;
  return out;
}
function union<T extends { id: string; at: number }>(a: T[], b: T[], cap: number): T[] {
  const m = new Map<string, T>();
  for (const x of [...a, ...b]) if (!m.has(x.id)) m.set(x.id, x);
  return [...m.values()].sort((x, y) => x.at - y.at || (x.id < y.id ? -1 : 1)).slice(-cap);
}
const day = (a: DayCount, b: DayCount): DayCount => ({ xp: Math.max(a.xp, b.xp), ms: Math.max(a.ms, b.ms), items: Math.max(a.items, b.items), right: Math.max(a.right, b.right), talks: Math.max(a.talks, b.talks), lessons: Math.max(a.lessons, b.lessons), reviews: Math.max(a.reviews, b.reviews), combo: Math.max(a.combo, b.combo), games: [...new Set([...a.games, ...b.games])].sort(), talkMs: Math.max(a.talkMs, b.talkMs), clean: Math.max(a.clean, b.clean) });
/** Latest wins; ties are broken by content so both devices agree. */
function latest<T extends { at: number }>(x: T, y: T): T {
  return x.at !== y.at ? (x.at > y.at ? x : y) : JSON.stringify(x) >= JSON.stringify(y) ? x : y;
}

/** Field by field: a short first visit on a new phone must not wipe the business facts typed on the laptop. */
function joinProfile(a: State["profile"], b: State["profile"]): State["profile"] {
  const newer = latest(a, b), older = newer === a ? b : a;
  return { at: newer.at, value: { ...older.value, ...newer.value } };
}

export function mergeStates(local: State, remote: State): State {
  const mistakes = new Map<string, State["mistakes"][number]>();
  for (const m of union(local.mistakes, remote.mistakes, LIMITS.mistakes * 2)) mistakes.set(`${m.wrong}|${m.right}`, m);
  const dismissed = mergeBy(local.dismissed, remote.dismissed, Math.max);
  for (const [k, m] of mistakes) if (m.at <= (dismissed[mistakeKey(m)] ?? 0)) mistakes.delete(k);
  // A rating built on 200 answers says more than one built on 12, whichever is newer.
  type R = { r: number; n: number; at: number };
  const ratings = mergeBy(local.ratings as Dict<R>, remote.ratings as Dict<R>, (a, b) => (a.n !== b.n ? (a.n > b.n ? a : b) : latest(a, b))) as State["ratings"];
  const history = mergeBy(local.history, remote.history, Math.max), lastDay = Object.keys(history).sort().at(-1);
  const [older, newer] = (local.createdAt || Infinity) <= (remote.createdAt || Infinity) ? [local, remote] : [remote, local];
  return {
    v: 1,
    device: local.device,
    lineage: local.lineage,
    createdAt: Math.min(local.createdAt || Infinity, remote.createdAt || Infinity) || 0,
    days: mergeBy(local.days, remote.days, (a, b) => mergeBy(a, b, day)),
    ratings,
    history: lastDay ? { ...history, [lastDay]: overall(ratings) } : history,
    start: Object.keys(older.start).length ? older.start : newer.start,
    trial: local.trial,
    rank: Math.max(local.rank, remote.rank),
    cards: mergeBy(local.cards, remote.cards, (a, b) => (a.last !== b.last ? (a.last > b.last ? a : b) : a.reps !== b.reps ? (a.reps > b.reps ? a : b) : a.due <= b.due ? a : b)),
    attempts: union(local.attempts, remote.attempts, LIMITS.attempts),
    tagNames: mergeBy(local.tagNames, remote.tagNames, (a, b) => (a >= b ? a : b)),
    talks: union(local.talks, remote.talks, LIMITS.talks),
    mistakes: [...mistakes.values()].sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1)).slice(-LIMITS.mistakes),
    lessons: mergeBy(local.lessons, remote.lessons, (a, b) => ({ stars: Math.max(a.stars, b.stars) as 1 | 2 | 3, best: Math.max(a.best, b.best), plays: Math.max(a.plays, b.plays), at: Math.max(a.at, b.at) })),
    bosses: mergeBy(local.bosses, remote.bosses, Math.min),
    exams: union(local.exams, remote.exams, LIMITS.exams),
    badges: mergeBy(local.badges, remote.badges, Math.min),
    quests: { ...local.quests, ...remote.quests },
    saved: mergeBy(local.saved, remote.saved, (a, b) => (Math.abs(a) !== Math.abs(b) ? (Math.abs(a) > Math.abs(b) ? a : b) : Math.max(a, b))),
    scripts: mergeBy(local.scripts, remote.scripts, latest),
    dismissed,
    settings: latest(local.settings, remote.settings),
    profile: joinProfile(local.profile, remote.profile),
  };
}
