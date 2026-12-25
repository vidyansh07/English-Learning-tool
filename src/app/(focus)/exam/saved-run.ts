/** The test in progress. It lives in this browser tab, so a reload or a dropped page does not cost the learner their answers. */
import type { Spoken } from "@/components/talk/TalkBox";
import type { ExamTask } from "@/content/schema";
import type { Answer, Version } from "./plan";

const KEY = "kooka-exam-run", KEEP_MS = 24 * 60 * 60 * 1000;
export interface SavedRun { test: ExamTask[]; answers: Answer[]; written: boolean; version: Version; at: number }

/** False = this browser does not let us save, so the screen must not promise it. Recordings are too big and stay out. */
export function saveRun(run: Omit<SavedRun, "at">, now = Date.now()): boolean {
  try {
    const answers = run.answers.map((a) => a.spoken && { text: a.spoken.text, seconds: a.spoken.seconds, pauses: a.spoken.pauses, typed: a.spoken.typed });
    sessionStorage.setItem(KEY, JSON.stringify({ at: now, version: run.version, written: run.written, ids: run.test.map((t) => t.id), answers }));
    return true;
  } catch { return false; }
}
export function clearRun(): void { try { sessionStorage.removeItem(KEY); } catch { /* nothing was saved */ } }

const spokenFrom = (x: unknown): Spoken | null | undefined => {
  if (x === null) return null;
  const v = x as Partial<Spoken>;
  if (typeof x !== "object" || typeof v.text !== "string" || typeof v.seconds !== "number" || !(v.seconds > 0)) return undefined;
  return { text: v.text, seconds: v.seconds, pauses: typeof v.pauses === "number" ? v.pauses : undefined, typed: v.typed === true };
};
/** A test that was started today and has at least one answer and one open question. Anything else is ignored. */
export function readRun(tasks: ExamTask[], now = Date.now()): SavedRun | null {
  try {
    const raw = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as { at: number; version: Version; written: boolean; ids: string[]; answers: unknown[] } | null;
    if (!raw || !(now - raw.at < KEEP_MS) || !raw.answers.length || raw.answers.length >= raw.ids.length) return null;
    const test = raw.ids.map((id) => tasks.find((t) => t.id === id)), spoken = raw.answers.map(spokenFrom);
    if (test.some((t) => !t) || spoken.some((x) => x === undefined)) return null; // the questions changed in an update
    return { test: test as ExamTask[], answers: spoken.map((x, i) => ({ task: test[i]!, spoken: x! })), written: raw.written === true, version: raw.version === "short" ? "short" : "full", at: raw.at };
  } catch { return null; }
}
