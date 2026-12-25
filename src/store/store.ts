"use client";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { create } from "zustand";
import type { Skill } from "@/content/schema";
import type { Exercise, Mistake, Result } from "@/engine/types";
import type { TalkReport, TalkScores } from "@/engine/speech";
import { earnedBadges, type Badge } from "@/engine/rewards";
import { uid } from "@/engine/random";
import { addPractice, addXp, applyGame, applyLesson, applyPlacement, applyResult, applyTalk, beginTrial, dropMistake, endTrial, initialState, LIMITS, regradeTalk, type ExamResult, type Profile, type Settings, type State } from "./state";
import { mergeStates } from "./merge";
import { reviveState } from "./revive";

export { reviveState };

const KEY = "kooka-v1";
/** Age of the progress on this device, in its own small key so a tab can check it before every save. */
const AGE = "kooka-age";
export const DAMAGED_KEY = `${KEY}-damaged`;

interface Actions {
  ready: boolean;
  /** Saving failed (storage is full or blocked): screens show a warning with a backup button. */
  unsaved: boolean;
  /** Unreadable progress was found at start; a copy waits under DAMAGED_KEY. */
  damaged: boolean;
  /** Badges won but not yet celebrated. */
  fresh: Badge[];
  answer: (ex: Exercise, r: Result, meta: { game: string; combo?: number; noCard?: boolean }) => void;
  finishTalk: (t: { game: string; title: string; text: string; report: TalkReport; level?: number; ai?: boolean; skill?: Skill }) => void;
  finishGame: (g: { game: string; skill: Skill; level: number; score: number; ms: number; xp: number; tag?: string; tagLabel?: string }) => void;
  finishLesson: (id: string, score: number) => void;
  winBoss: (id: string, rank?: number) => void;
  /** Start ratings from the placement test. Only for a learner who has not practised yet. */
  place: (level: number, marks: { skill: Skill; right: number; total: number }[]) => void;
  /** Boss rounds: call beginTrial at the start, endTrial(won) at the end. A reload in between counts as lost. */
  beginTrial: () => void;
  endTrial: (won: boolean) => void;
  /** Time spent on practice that is not one question or one talk (Brain Lock rounds). */
  addPractice: (game: string, ms: number) => void;
  /** Replace the estimate of the talk with this text by the AI coach's scores. */
  regradeTalk: (text: string, ai: Pick<TalkScores, "clarity" | "words" | "grammar" | "structure">, /** Highest total, when the task limits it (a retell that misses the story). */ max?: number) => void;
  finishExam: (e: Omit<ExamResult, "id" | "at">) => void;
  claimQuest: (key: string, xp: number) => void;
  toggleSaved: (id: string) => void;
  saveScript: (id: string, text: string) => void;
  addMistakes: (list: Omit<Mistake, "id" | "at">[]) => void;
  removeMistake: (id: string) => void;
  dismiss: (id: string) => void;
  setSettings: (s: Partial<Settings>) => void;
  setProfile: (p: Partial<Profile>) => void;
  /** Join progress from another device, tab or backup file. */
  absorb: (other: State) => void;
  replaceAll: (other: State) => void;
  reset: () => void;
  clearFresh: () => void;
}
export type Store = State & Actions;

/** Only the data, without actions. */
export function snapshot(s: Store | State): State {
  const { v, device, lineage, createdAt, days, ratings, history, start, trial, rank, cards, attempts, tagNames, talks, mistakes, lessons, bosses, exams, badges, quests, saved, scripts, dismissed, settings, profile } = s;
  return { v, device, lineage, createdAt, days, ratings, history, start, trial, rank, cards, attempts, tagNames, talks, mistakes, lessons, bosses, exams, badges, quests, saved, scripts, dismissed, settings, profile };
}

export const useStore = create<Store>()((set, get) => {
  /** Apply a change, then award any badge it earned. */
  const change = (f: (s: State) => State) => {
    const next = f(snapshot(get()));
    const now = Date.now();
    // During a boss round ratings are on trial, so a rating badge waits until the round is won.
    const won = (next.trial ? [] : earnedBadges(next, now)).filter((b) => !(b.id in next.badges));
    set(won.length ? { ...next, badges: { ...next.badges, ...Object.fromEntries(won.map((b) => [b.id, now])) }, fresh: [...get().fresh, ...won] } : next);
  };
  return {
    ...initialState(),
    ready: false,
    unsaved: false,
    damaged: false,
    fresh: [],
    answer: (ex, r, meta) => change((s) => applyResult(s, ex, r, { ...meta, now: Date.now() })),
    finishTalk: (t) => change((s) => applyTalk(s, { ...t, now: Date.now() })),
    finishGame: (g) => change((s) => applyGame(s, { ...g, now: Date.now() })),
    finishLesson: (id, score) => change((s) => applyLesson(s, id, score, Date.now())),
    winBoss: (id, rank) => change((s) => addXp({ ...s, bosses: { ...s.bosses, [id]: s.bosses[id] ?? Date.now() }, rank: Math.max(s.rank, rank ?? 0) }, 50, Date.now())),
    place: (level, marks) => change((s) => applyPlacement(s, level, marks, Date.now())),
    beginTrial: () => change(beginTrial),
    endTrial: (won) => change((s) => endTrial(s, won, Date.now())),
    addPractice: (game, ms) => change((s) => addPractice(s, game, ms, Date.now())),
    regradeTalk: (text, ai, max) => change((s) => regradeTalk(s, text, ai, max)),
    finishExam: (e) => change((s) => addXp({ ...s, exams: [...s.exams, { ...e, id: uid(), at: Date.now() }].slice(-LIMITS.exams) }, e.ai ? 0 : 60, Date.now())), // the AI check re-reads a finished test: no second reward
    claimQuest: (key, xp) => { if (!get().quests[key]) change((s) => addXp({ ...s, quests: { ...s.quests, [key]: true } }, xp, Date.now())); },
    /** Positive time = saved, negative time = removed, so an un-save also syncs. */
    toggleSaved: (id) => change((s) => ({ ...s, saved: { ...s.saved, [id]: (s.saved[id] ?? 0) > 0 ? -Date.now() : Date.now() } })),
    saveScript: (id, text) => change((s) => ({ ...s, scripts: { ...s.scripts, [id]: { text, at: Date.now() } } })),
    addMistakes: (list) => change((s) => ({ ...s, mistakes: [...s.mistakes.filter((m) => !list.some((x) => x.wrong === m.wrong)), ...list.map((m) => ({ ...m, id: uid(), at: Date.now() }))].slice(-LIMITS.mistakes) })),
    removeMistake: (id) => change((s) => dropMistake(s, id, Date.now())),
    dismiss: (id) => change((s) => ({ ...s, dismissed: { ...s.dismissed, [id]: Date.now() } })),
    setSettings: (p) => change((s) => ({ ...s, settings: { value: { ...s.settings.value, ...p }, at: Date.now() } })),
    setProfile: (p) => change((s) => ({ ...s, profile: { value: { ...s.profile.value, ...p }, at: Date.now() } })),
    absorb: (other) => change((s) => mergeStates(s, other)),
    /** Take over a whole other state (account change, or a reset made in another tab). */
    replaceAll: (other) => { set({ ...other, device: get().device, fresh: [] }); },
    reset: () => { const now = Date.now(); set({ ...initialState(now, get().device), fresh: [] }); lastWritten = ""; try { localStorage.setItem(AGE, String(now)); } catch { /* saveNow reports it */ } saveNow(); },
    clearFresh: () => set({ fresh: [] }),
  };
});

/* ---------- Saving on this device ---------- */
let timer: ReturnType<typeof setTimeout> | undefined;
let lastWritten = "";
const read = (raw: string | null): State | null => { try { return raw ? reviveState(JSON.parse(raw), uid()) : null; } catch { return null; } };

/** Progress was reset or replaced in another tab: take that state instead of writing ours over it. */
function overtaken(): boolean {
  if (Number(localStorage.getItem(AGE) ?? 0) <= useStore.getState().lineage) return false;
  const raw = localStorage.getItem(KEY), other = read(raw);
  if (!other) return false;
  lastWritten = raw!;
  useStore.getState().replaceAll(other);
  return true;
}
export function saveNow(): void {
  clearTimeout(timer); timer = undefined;
  if (!useStore.getState().ready) return;
  try { if (overtaken()) return; } catch { /* storage is blocked: the attempts below report it */ }
  let data = snapshot(useStore.getState());
  for (let i = 0; i < 3; i++) {
    try {
      const body = JSON.stringify(data);
      if (body !== lastWritten) { localStorage.setItem(KEY, body); localStorage.setItem(AGE, String(data.lineage)); lastWritten = body; }
      if (useStore.getState().unsaved) useStore.setState({ unsaved: false });
      return;
    } catch { data = { ...data, attempts: data.attempts.slice(-Math.floor(400 / (i + 1))), talks: data.talks.slice(-20) }; } // storage is full: keep what matters most
  }
  if (!useStore.getState().unsaved) useStore.setState({ unsaved: true });
}

let started = false;
/** Load saved progress once, then keep it saved. Called by the app shell. */
export function startStore(): void {
  if (started || typeof window === "undefined") return;
  started = true;
  let raw: string | null = null, damaged = false;
  try {
    raw = localStorage.getItem(KEY);
    if (raw && !read(raw)) localStorage.setItem(DAMAGED_KEY, raw); // never throw away what we cannot read
    damaged = localStorage.getItem(DAMAGED_KEY) !== null;
  } catch { /* storage is blocked, for example in a strict private window */ }
  const saved = read(raw);
  // A boss round that was cut off by a reload counts as not played.
  useStore.setState({ ...(saved ? endTrial(saved, false, Date.now()) : initialState(Date.now(), uid())), ready: true, damaged });
  useStore.subscribe(() => { timer ??= setTimeout(saveNow, 400); });
  if (!saved) saveNow();
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") saveNow(); });
  window.addEventListener("pagehide", saveNow);
  // Another tab saved. Same progress: take its work in. Newer progress (a reset or account change): follow it.
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY || !e.newValue || e.newValue === lastWritten) return;
    const other = read(e.newValue), mine = useStore.getState().lineage;
    if (!other || other.lineage < mine) return;
    lastWritten = e.newValue;
    if (other.lineage > mine) { clearTimeout(timer); timer = undefined; useStore.getState().replaceAll(other); }
    else useStore.getState().absorb({ ...other, trial: null });
  });
}

/* ---------- Small hooks ---------- */
/** False on the server and until saved progress is loaded. Show a quiet placeholder until then. */
export const useReady = () => useStore((s) => s.ready);
export const useSettings = () => useStore((s) => s.settings.value);
export const useProfile = () => useStore((s) => s.profile.value);
/** The progress data as one object, for engine functions that need all of it. */
export function useData(): State { const s = useStore(); return useMemo(() => snapshot(s), [s]); }
/** Current time that refreshes every minute, so banners and timers stay honest. */
export function useNow(everyMs = 60000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), everyMs); return () => clearInterval(t); }, [everyMs]);
  return now;
}
export function useOnline(): boolean {
  return useSyncExternalStore((f) => { window.addEventListener("online", f); window.addEventListener("offline", f); return () => { window.removeEventListener("online", f); window.removeEventListener("offline", f); }; }, () => navigator.onLine, () => true);
}
export type { TalkScores };
