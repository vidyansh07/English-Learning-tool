/**
 * Read saved progress from this device, a backup file or the online copy. Accept older versions,
 * fill gaps, and drop single values of the wrong type, so one bad value can never break a screen.
 */
import { SKILLS } from "@/content/schema";
import { DEFAULT_SETTINGS, EMPTY_DAY, initialState, type DayCount, type State } from "./state";

type Rec = Record<string, unknown>;
const isObj = (x: unknown): x is Rec => Boolean(x) && typeof x === "object" && !Array.isArray(x);
const num = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
const str = (x: unknown): x is string => typeof x === "string";
const has = (x: unknown, nums: string[], strs: string[] = []): boolean => isObj(x) && nums.every((k) => num(x[k])) && strs.every((k) => str(x[k]));

function dict<T>(x: unknown, ok: (v: unknown, k: string) => boolean): Record<string, T> {
  return isObj(x) ? (Object.fromEntries(Object.entries(x).filter(([k, v]) => k !== "__proto__" && ok(v, k))) as Record<string, T>) : {};
}
const list = <T,>(x: unknown, ok: (v: unknown) => boolean): T[] => (Array.isArray(x) ? (x.filter(ok) as T[]) : []);
const strings = (x: unknown) => Array.isArray(x) && x.every(str);
const DAY = /^\d{4}-\d\d-\d\d$/;
const TALK = ["clarity", "words", "grammar", "fluency", "structure"];

function settings(x: unknown): State["settings"]["value"] {
  const v = isObj(x) ? x : {}, out = { ...DEFAULT_SETTINGS };
  for (const k of Object.keys(out) as (keyof typeof out)[]) if (typeof v[k] === typeof DEFAULT_SETTINGS[k] || (k === "voice" && (v[k] === null || str(v[k])))) (out as Rec)[k] = v[k];
  if (![5, 15, 30, 60].includes(out.dailyMinutes)) out.dailyMinutes = 15;
  if (!["system", "light", "dark"].includes(out.theme)) out.theme = "system";
  out.rate = Math.min(1.4, Math.max(0.5, out.rate));
  return out;
}

export function reviveState(raw: unknown, device: string): State | null {
  if (!isObj(raw) || raw.v !== 1) return null;
  const base = initialState(Date.now(), device), skill = (_: unknown, k: string) => (SKILLS as readonly string[]).includes(k);
  const rating = (v: unknown, k: string) => skill(v, k) && has(v, ["r", "n", "at"]);
  const stamped = (x: unknown) => (isObj(x) && num(x.at) ? x.at : 0);
  const profile = isObj(raw.profile) && isObj(raw.profile.value) ? raw.profile.value : {};
  return {
    v: 1, device: str(raw.device) && raw.device ? raw.device : device,
    lineage: num(raw.lineage) ? raw.lineage : 0, createdAt: num(raw.createdAt) && raw.createdAt > 0 ? raw.createdAt : base.createdAt,
    rank: Math.min(5, Math.max(0, Math.floor(Number(raw.rank) || 0))),
    days: Object.fromEntries(Object.entries(dict<Rec>(raw.days, (v, k) => DAY.test(k) && isObj(v))).map(([d, byDevice]) => [d, Object.fromEntries(Object.entries(byDevice).filter(([, c]) => has(c, ["xp", "ms", "items", "right"])).map(([k, c]) => { const n = { ...EMPTY_DAY, ...(c as DayCount) }; return [k, { ...n, games: strings(n.games) ? n.games : [] }]; }))])),
    ratings: dict(raw.ratings, rating), trial: isObj(raw.trial) ? dict(raw.trial, rating) : null,
    start: dict(raw.start, (v, k) => skill(v, k) && num(v)),
    history: dict(raw.history, (v, k) => DAY.test(k) && num(v)),
    cards: dict(raw.cards, (v) => has(v, ["due", "s", "d", "reps", "lapses", "state", "last"])),
    attempts: list(raw.attempts, (v) => has(v, ["at", "score", "ms", "level"], ["id", "card", "tag", "skill", "kind", "game"])),
    tagNames: dict(raw.tagNames, str),
    talks: list(raw.talks, (v) => has(v, ["at", "seconds", "wpm", "overall"], ["id", "game", "title", "text"]) && has((v as Rec).scores, TALK) && strings((v as Rec).tired) && strings((v as Rec).missed)),
    mistakes: list(raw.mistakes, (v) => has(v, ["at"], ["id", "wrong", "right", "why", "tag", "source"])),
    lessons: dict(raw.lessons, (v) => has(v, ["stars", "best", "plays", "at"])),
    exams: list(raw.exams, (v) => has(v, ["at", "overall"], ["id"]) && has((v as Rec).scores, TALK) && Array.isArray((v as Rec).parts) && ((v as Rec).parts as unknown[]).every(num)),
    bosses: dict(raw.bosses, num), badges: dict(raw.badges, num), saved: dict(raw.saved, num), dismissed: dict(raw.dismissed, num), quests: dict(raw.quests, (v) => v === true),
    scripts: dict(raw.scripts, (v) => has(v, ["at"], ["text"])),
    settings: { at: stamped(raw.settings), value: settings(isObj(raw.settings) ? raw.settings.value : null) },
    profile: { at: stamped(raw.profile), value: { ...dict<string>(profile, (v, k) => str(v) && !["focus", "startLevel", "onboarded"].includes(k)), ...(profile.onboarded === true && { onboarded: true }), ...(num(profile.startLevel) && { startLevel: profile.startLevel }), ...(Array.isArray(profile.focus) && { focus: profile.focus.filter((k) => str(k) && skill(null, k)) }) } as State["profile"]["value"] },
  };
}
