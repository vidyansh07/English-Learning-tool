import { analyseTalk, type TalkReport } from "@/engine/speech";
import { gameById } from "@/engine/games";
import type { Attempt } from "@/engine/types";
import type { Talk } from "@/store/state";

const OTHER: Record<string, string> = { "free-talk": "Free talk", lesson: "Lesson", talk: "Blueprint", exam: "Speaking test", blueprint: "Blueprint" };
export const gameName = (id: string) => gameById(id)?.title ?? OTHER[id] ?? "Speaking task";

/** The one thing to work on, in a few words. Saved with the talk as a tag; worked out again for old ones. */
export function focusLine(t: Talk, attempts: Attempt[]): string {
  const tag = attempts.find((a) => a.id === t.id)?.tag ?? (t.missed.length ? "talk:structure" : t.fillersPerMin >= 3 ? "talk:fillers" : t.tired[0] ? `tired:${t.tired[0]}` : "talk:polish");
  if (tag === "talk:structure") return t.missed[0] ? `Add: ${t.missed[0].toLowerCase()}` : "Put your points in order";
  if (tag === "talk:fillers") return "Breathe instead of fillers";
  if (tag === "talk:pace") return t.wpm > 160 ? "Slow down" : "Use shorter sentences";
  if (tag === "talk:length") return "Say a little more";
  if (tag === "talk:unsure") return "Leave out \"I guess\" and \"maybe\"";
  if (tag.startsWith("tired:")) return `Replace "${tag.slice(6)}"`;
  if (tag.startsWith("g-")) return tag === "g-articles" ? "Check a, an and the" : "Fix one grammar point";
  return "Clear. Make it shorter";
}
/** The saved scores, with corrections and marks worked out again from the text. */
export function reportOf(t: Talk): TalkReport {
  const typed = t.wpm === 0, fresh = analyseTalk({ text: t.text, seconds: t.seconds, typed });
  const covered = t.missed.map((label) => ({ label, hit: false }));
  const focus = t.missed[0] && fresh.focus.tag === "talk:polish" ? { title: `Add: ${t.missed[0]}`, detail: "I did not hear this point. Give it one clear sentence of its own.", tag: "talk:structure" } : fresh.focus;
  return { ...fresh, wpm: t.wpm, overall: t.overall, scores: t.scores, covered, focus };
}
export function dayName(at: number, now: number): string {
  const day = (x: number) => new Date(x).setHours(0, 0, 0, 0), gap = Math.round((day(now) - day(at)) / 864e5);
  return gap <= 0 ? "Today" : gap === 1 ? "Yesterday" : gap < 7 ? new Date(at).toLocaleDateString("en-AU", { weekday: "long" }) : new Date(at).toLocaleDateString("en-AU", { day: "numeric", month: "short" });
}
