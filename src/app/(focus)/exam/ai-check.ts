/** The AI coach reads every answer of a finished test. Its scores replace the quick estimate; fluency stays from the app, which heard the pace. */
import type { TalkScores } from "@/engine/speech";
import type { TaskAnswer } from "@/lib/ai-types";
import type { Mistake } from "@/engine/types";
import { scoreTest, type ExamScore, type Marked } from "./plan";

export type Coached = TaskAnswer<"coach">;
export type FourScores = Pick<TalkScores, "clarity" | "words" | "grammar" | "structure">;
export const FOUR = ["clarity", "words", "grammar", "structure"] as const;
const mean = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) / xs.length);
/** An answer with nothing in it has nothing to read: it keeps its zero. */
export const readable = (m: Marked) => (m.spoken?.text.trim().length ?? 0) >= 3 && m.report.words > 0;
const topicTag = (f: Coached["fixes"][number]) => (f.topic === "word-choice" ? "tired:good" : `g-${f.topic}`);
const realFixes = (out: Coached) => out.fixes.filter((f) => f.wrong.trim() && f.wrong.trim() !== f.right.trim());

/** One answer with the coach's scores. Like the quick check, a very short answer cannot get full marks: it shows too little. */
export function withCoach(m: Marked, out: Coached): Marked {
  const enough = Math.min(1, m.report.words / 25), four = Object.fromEntries(FOUR.map((k) => [k, Math.round(Math.min(100, Math.max(0, out.scores[k])) * enough)])) as unknown as FourScores;
  const scores = { ...m.report.scores, ...four }, score = mean(m.spoken?.typed ? Object.values(four) : Object.values(scores)), low = m.spoken!.text.toLowerCase();
  const corrections = realFixes(out).map((f) => ({ wrong: f.wrong, right: f.right, why: f.why, tag: topicTag(f), index: low.indexOf(f.wrong.toLowerCase()) })).filter((c) => c.index >= 0).sort((a, b) => a.index - b.index);
  const covered = m.report.covered.map((c) => ({ ...c, hit: c.hit || out.covered.includes(c.label) }));
  return { ...m, score, coached: out, report: { ...m.report, scores, overall: score, corrections, covered, focus: { title: "Next time", detail: out.nextStep, tag: "talk:coach" } } };
}
export interface Rechecked { marked: Marked[]; score: ExamScore; slips: number }
export function recheck(marked: Marked[], answers: ReadonlyMap<string, Coached>): Rechecked {
  const all = marked.map((m) => { const out = answers.get(m.task.id); return out ? withCoach(m, out) : m; });
  return { marked: all, score: scoreTest(all), slips: [...answers.values()].reduce((n, o) => n + realFixes(o).length, 0) };
}
export const mistakesOf = (out: Coached): Omit<Mistake, "id" | "at">[] => realFixes(out).slice(0, 3).map((f) => ({ wrong: f.wrong, right: f.right, why: f.why, tag: topicTag(f), source: "ai" as const }));
