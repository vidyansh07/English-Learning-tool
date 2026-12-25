/** The speaking test: answers survive a reload, and the AI check changes the score fairly. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { recheck, withCoach, type Coached } from "@/app/(focus)/exam/ai-check";
import { bandOf, buildTest, emptyReport, oneEach, scoreTest, type Marked } from "@/app/(focus)/exam/plan";
import { clearRun, readRun, saveRun } from "@/app/(focus)/exam/saved-run";
import type { ExamTask } from "@/content/schema";
import pack from "@/content/generated/exam.json";
import { analyseTalk } from "@/engine/speech";

const tasks = pack as unknown as ExamTask[], NOW = 1_800_000_000_000;
const LONG = "We help small clinics answer every call. The problem was missed calls after hours, so we built a voice agent for one clinic in Melbourne. It answers the phone, books the patient and sends a reminder. The result was thirty one extra bookings in the first month.";
const spoken = (text: string, typed = false) => ({ text, seconds: 40, typed });
const mark = (task: ExamTask, text: string | null, typed = false): Marked => { const s = text ? spoken(text, typed) : null, report = s ? analyseTalk({ ...s, keyPoints: task.keyPoints }) : emptyReport(task); return { task, spoken: s, report, score: s ? report.overall : 0 }; };
const coach = (n: number, extra: Partial<Coached> = {}): Coached => ({ corrected: "", fixes: [], upgrades: [], scores: { clarity: n, words: n, grammar: n, structure: n }, covered: [], better: "Better.", praise: "Good.", nextStep: "Pause after the price.", ...extra });

describe("a test in progress", () => {
  let box: Record<string, string>;
  beforeEach(() => { box = {}; vi.stubGlobal("sessionStorage", { getItem: (k: string) => box[k] ?? null, setItem: (k: string, v: string) => { box[k] = v; }, removeItem: (k: string) => { delete box[k]; } }); });
  afterEach(() => vi.unstubAllGlobals());
  const test = buildTest(tasks, "short", new Set(), () => 0.4), answers = [{ task: test[0]!, spoken: spoken(LONG) }, { task: test[1]!, spoken: null }];
  it("comes back with its answers, skipped ones too", () => {
    expect(saveRun({ test, answers: [{ ...answers[0]!, spoken: { ...spoken(LONG), audio: new Blob(["x"]), audioUrl: "blob:x" } }, answers[1]!], written: false, version: "short" }, NOW)).toBe(true);
    expect(JSON.stringify(box)).not.toContain("blob:");
    const run = readRun(tasks, NOW + 60_000)!;
    expect(run.test.map((t) => t.id)).toEqual(test.map((t) => t.id));
    expect(run.answers).toEqual([{ task: test[0], spoken: { ...spoken(LONG), pauses: undefined } }, { task: test[1], spoken: null }]);
    expect([run.version, run.written]).toEqual(["short", false]);
    clearRun();
    expect(readRun(tasks, NOW)).toBeNull();
  });
  it("is not offered when it is empty, finished, old, broken or about questions we no longer have", () => {
    const put = (a: typeof answers, at = NOW) => saveRun({ test, answers: a, written: false, version: "short" }, at);
    put([]); expect(readRun(tasks, NOW)).toBeNull();
    put(test.map((task) => ({ task, spoken: spoken(LONG) }))); expect(readRun(tasks, NOW)).toBeNull();
    put(answers, NOW - 25 * 3600e3); expect(readRun(tasks, NOW)).toBeNull();
    put(answers); expect(readRun(tasks.filter((t) => t.id !== test[3]!.id), NOW)).toBeNull();
    for (const bad of ["{", "null", "[]", "{\"at\":1}", JSON.stringify({ at: NOW, ids: test.map((t) => t.id), answers: [{ text: 5 }] })]) { box["kooka-exam-run"] = bad; expect(readRun(tasks, NOW)).toBeNull(); }
  });
  it("says so when the browser cannot save", () => {
    vi.stubGlobal("sessionStorage", { setItem: () => { throw new Error("blocked"); }, getItem: () => { throw new Error("blocked"); }, removeItem: () => { throw new Error("blocked"); } });
    expect(saveRun({ test, answers, written: false, version: "short" }, NOW)).toBe(false);
    expect(readRun(tasks, NOW)).toBeNull();
    expect(clearRun).not.toThrow();
  });
});

describe("the AI check", () => {
  const test = buildTest(tasks, "short", new Set(), () => 0.4);
  it("keeps fluency from the app and replaces the other four lines", () => {
    const m = mark(test[0]!, LONG), c = withCoach(m, coach(90));
    expect(c.report.scores).toEqual({ clarity: 90, words: 90, grammar: 90, structure: 90, fluency: m.report.scores.fluency });
    expect(c.score).toBe(Math.round((360 + m.report.scores.fluency) / 5));
    expect(withCoach(mark(test[0]!, LONG, true), coach(90)).score).toBe(90);
  });
  it("does not give full marks to a very short answer", () => { expect(withCoach(mark(test[0]!, "Yes, we can do that for you."), coach(95)).score).toBeLessThan(45); });
  it("ignores numbers outside 0 to 100 and corrections that change nothing", () => {
    const c = withCoach(mark(test[0]!, LONG), coach(140, { fixes: [{ wrong: "one clinic", right: "one clinic", why: "", topic: "articles" }, { wrong: "Small clinics", right: "the small clinics", why: "x", topic: "articles" }, { wrong: "not in the text", right: "y", why: "x", topic: "tenses" }] }));
    expect(c.report.scores.grammar).toBe(100);
    expect(c.report.corrections.map((x) => [x.wrong, x.tag, x.index])).toEqual([["Small clinics", "g-articles", LONG.indexOf("small clinics")]]);
  });
  it("scores the whole test again, and a skipped question stays at zero", () => {
    const marked = test.map((t, i) => mark(t, i === 2 ? null : LONG)), before = scoreTest(marked);
    const r = recheck(marked, new Map(marked.filter((m) => m.spoken).map((m) => [m.task.id, coach(92, { fixes: [{ wrong: "one clinic", right: "a clinic", why: "x", topic: "articles" }] })])));
    expect(r.score.parts[2]).toBe(0);
    expect(r.score.parts[0]).toBeGreaterThan(before.parts[0]!);
    expect(r.slips).toBe(4);
    expect(marked[0]!.coached).toBeUndefined();
  });
  it("counts a test once in the progress line, even when the AI read it again", () => {
    const e = (id: string, at: number, ai: boolean, short = true) => ({ id, at, ai, short, overall: 70, parts: [], scores: { clarity: 1, words: 1, grammar: 1, fluency: 1, structure: 1 } });
    expect(oneEach([e("a", 0, false), e("b", 9e4, true), e("c", 9e8, false), e("d", 9e8 + 1000, true, false), e("e", 2e9, false)]).map((x) => x.id)).toEqual(["b", "c", "d", "e"]);
  });
  it("gives the top band only after the check", () => {
    expect(bandOf(88, false).name).toBe("Solid");
    expect(bandOf(88, true).name).toBe("Client-ready");
    const best = scoreTest(test.map((t) => mark(t, t.modelAnswer)));
    expect(best.overall).toBeLessThanOrEqual(84);
  });
});
