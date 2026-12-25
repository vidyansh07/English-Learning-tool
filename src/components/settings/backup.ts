"use client";
/** Files that leave or enter the app, and everything that is deleted from this device. */
import { plural } from "@/components/progress/numbers";
import { uid } from "@/engine/random";
import { dayOf } from "@/engine/days";
import { refreshAi } from "@/lib/ai";
import { mergeStates } from "@/store/merge";
import { dayTotal, type State } from "@/store/state";
import { DAMAGED_KEY, reviveState, snapshot, useStore } from "@/store/store";

function download(name: string, type: string, body: string) {
  const url = URL.createObjectURL(new Blob([body], { type })), a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
export function exportBackup(): void { download(`kooka-backup-${dayOf(Date.now())}.json`, "application/json", JSON.stringify(snapshot(useStore.getState()), null, 1)); }
export const hasDamaged = () => { try { return localStorage.getItem(DAMAGED_KEY) !== null; } catch { return false; } };
/** The progress that could not be read at start. True when there was something to save. */
export function exportDamaged(): boolean {
  const raw = localStorage.getItem(DAMAGED_KEY);
  if (raw) download(`kooka-damaged-${dayOf(Date.now())}.json`, "application/json", raw);
  return Boolean(raw);
}
export function dropDamaged(): void { localStorage.removeItem(DAMAGED_KEY); useStore.setState({ damaged: false }); }

/** Two entries stay: the look of the app, and the new empty progress, which tells other open tabs to start again too. */
const STAYS = ["kooka-theme", "kooka-v1", "kooka-age"];
/** Delete every trace of the learner in this browser: progress, passcode, account mark, reading list, last test. */
export function wipeDevice(): void {
  for (const store of [localStorage, sessionStorage]) for (const k of Object.keys(store)) if (k.startsWith("kooka-") && !STAYS.includes(k)) store.removeItem(k);
  useStore.setState({ damaged: false });
  useStore.getState().reset(); // last: open tabs follow this at once, and the rest is gone by then
  void refreshAi();
}

/** The same text for the same progress, whatever the order of the keys and of the game names in a day. */
const canonical = (v: unknown) => JSON.stringify(v, (k, x: unknown) => (k === "games" && Array.isArray(x) ? [...x].sort() : x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
/** What a backup added. Counted from the day totals: the list of single answers is capped, so its length says nothing. */
export function joinReport(before: State, after: State): string {
  const sum = (s: State, k: "items" | "talks") => Object.keys(s.days).reduce((t, d) => t + dayTotal(s, d)[k], 0), size = (o: object) => Object.keys(o).length;
  const parts = ([["answer", sum(after, "items") - sum(before, "items")], ["talk", sum(after, "talks") - sum(before, "talks")], ["lesson", size(after.lessons) - size(before.lessons)], ["test", after.exams.length - before.exams.length], ["script", size(after.scripts) - size(before.scripts)]] as const).filter(([, n]) => n > 0).map(([what, n]) => plural(n, what));
  if (parts.length) return `Backup joined. New here: ${parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0]}. Nothing you already had was lost.`;
  // Joining a state with itself puts the lists in order, so only real changes are left to compare.
  return canonical(mergeStates(before, before)) === canonical(after) ? "Backup read. This device already had everything in it." : "Backup joined. It had no new practice, only newer details such as saved words, settings or your story.";
}

const num = (x: unknown) => typeof x === "number" && Number.isFinite(x), str = (x: unknown) => typeof x === "string";
/** The parts of a backup that every screen reads must have the right shape, or the app would break after joining it. */
export function soundBackup(s: State): boolean {
  try {
    return s.attempts.every((a) => str(a.id) && num(a.at) && str(a.card) && str(a.tag) && str(a.skill) && str(a.game) && num(a.score) && num(a.ms))
      && s.talks.every((t) => str(t.id) && num(t.at) && str(t.text) && num(t.wpm) && num(t.overall) && Array.isArray(t.tired) && Array.isArray(t.missed) && Object.values(t.scores).every(num))
      && s.mistakes.every((m) => str(m.id) && str(m.wrong) && str(m.right) && str(m.tag)) && s.exams.every((e) => str(e.id) && num(e.overall) && Array.isArray(e.parts))
      && Object.values(s.cards).every((c) => num(c.due) && num(c.s) && num(c.last)) && Object.values(s.lessons).every((l) => num(l.stars) && num(l.best)) && Object.values(s.ratings).every((r) => num(r.r) && num(r.n))
      && Object.entries(s.days).every(([d, by]) => /^\d{4}-\d\d-\d\d$/.test(d) && Object.values(by).every((c) => num(c.xp) && num(c.ms) && num(c.items) && num(c.right) && Array.isArray(c.games)));
  } catch { return false; }
}
export type ReadResult = { ok: true; state: State } | { ok: false; message: string };
export async function readBackup(file: File): Promise<ReadResult> {
  if (file.size > 20e6) return { ok: false, message: "This file is too big to be a Kooka backup." };
  let raw: unknown;
  try { raw = JSON.parse(await file.text()); } catch { return { ok: false, message: "This file is not a Kooka backup. Choose the file whose name starts with kooka-backup." }; }
  const r = raw as Partial<State> | null;
  if (!r || typeof r !== "object" || !r.days || !Array.isArray(r.attempts)) return { ok: false, message: "This file is not a Kooka backup. Choose the file whose name starts with kooka-backup." };
  const state = reviveState(raw, uid());
  if (!state) return { ok: false, message: "This backup comes from another version of Kooka and cannot be read here." };
  return soundBackup(state) ? { ok: true, state } : { ok: false, message: "This backup is damaged, so nothing was changed. Try an older one." };
}

const pad = (n: number) => String(n).padStart(2, "0");
/** A daily event at the learner's own clock time ("floating": no time zone, so 7 pm stays 7 pm when you travel). */
export function reminderFile(time: string, minutes: number, link: string, now = new Date()): string {
  const [h = 19, m = 0] = time.split(":").map(Number), first = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m);
  if (first <= now) first.setDate(first.getDate() + 1);
  const start = `${first.getFullYear()}${pad(first.getMonth() + 1)}${pad(first.getDate())}T${pad(h)}${pad(m)}00`, stamp = now.toISOString().replace(/[-:]|\.\d+/g, "");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Kooka//Daily practice//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT", "UID:daily-practice@kooka", `DTSTAMP:${stamp}`, `DTSTART:${start}`, `DURATION:PT${minutes}M`, "RRULE:FREQ=DAILY", "SUMMARY:Practise English with Kooka", "DESCRIPTION:Open today's plan. Three minutes still count.", `URL:${link}`, "TRANSP:TRANSPARENT", "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:PT0S", "DESCRIPTION:Practise English with Kooka", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
}
export function saveReminder(time: string, minutes: number): void { download("kooka-reminder.ics", "text/calendar", reminderFile(time, minutes, location.origin)); }
