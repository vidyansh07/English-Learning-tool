import { describe, expect, it } from "vitest";
import blueprints from "@/content/generated/blueprints.json";
import jargon from "@/content/generated/jargon.json";
import stories from "@/content/generated/stories.json";
import type { Blueprint, JargonEntry, Story } from "@/content/schema";
import { fillSlots } from "@/content/slots";
import { analyseTalk } from "@/engine/speech";
import { rate } from "@/engine/rating";
import { initialState, type State } from "@/store/state";
import { reportFor } from "@/components/talk/Scorecard";
import { LOW, markText, notClear, reasonFor, sampleFor, verdict } from "@/components/talk/reasons";
import { judgeOwnWords } from "@/components/games/client/logic";
import { buildScript, checkWords, hardestLine } from "@/components/games/memory/script";
import { retellCap, retellTitle } from "@/components/games/memory/stories";
import { CUT_SHORT, judgeExplanation, jumps, jumpScore, withGrammar } from "@/components/games/speaking/tools";

const S = stories as unknown as Story[], B = blueprints as unknown as Blueprint[], J = jargon as unknown as JargonEntry[];
const BROKEN = "yesterday I go to client office and I show demo of AI agent he like it and he ask price I say 500 dollar he agree and we start work next week my team make this agent in two week and customer is happy";
const UNSURE = "I guess maybe we can do something for you but I am not sure hopefully it will work and I will try my best somehow and just wanted to say that maybe we can start next month if it is okay for you";
const PIZZA = "I like to eat pizza with my friends on Friday evening. Then we walk home and talk about the football game. It was a warm night and the sky was very clear.";

describe("the words around a score", () => {
  it("calls a talk client-ready only when the AI coach has read it", () => {
    expect([10, 49, 50, 69, 70, 84, 85, 100].map((n) => verdict(n))).toEqual(["First draft", "First draft", "Getting there", "Getting there", "Solid", "Solid", "Solid", "Solid"]);
    expect([84, 85].map((n) => verdict(n, true))).toEqual(["Solid", "Client-ready"]);
  });
  it("gives a reason for every low score", () => {
    const talks = [BROKEN, UNSURE, PIZZA, "table water monkey running blue seven computer yesterday mango chair phone green happy river window paper", "we build good things for good clients", "um so uh we uh make um the the app you know and um it is um very good"];
    for (const text of talks) for (const seconds of [6, 20, 60]) for (const keyPoints of [undefined, S[0]!.keyPoints]) {
      const r = analyseTalk({ text, seconds, keyPoints });
      for (const [k, n] of Object.entries(r.scores)) if (n < LOW) expect(reasonFor(k as "clarity", r), `${k} ${n}: ${text}`).not.toBe("");
    }
    expect(reasonFor("clarity", analyseTalk({ text: UNSURE, seconds: 25 }))).toBe('7 unsure phrases, such as "maybe we can"');
    expect(notClear(analyseTalk({ text: "table water monkey running blue seven computer yesterday mango chair phone green happy river", seconds: 10 }))).toBe(true);
  });
  it("marks slips, fillers and unsure phrases where they were said, and leaves normal English alone", () => {
    const text = "I guess what kind of clinic you run, um, you know, matters", r = analyseTalk({ text, seconds: 10 }), marks = markText(text, r, []);
    expect(marks.map((p) => p.text).join("")).toBe(text);
    expect(marks.filter((p) => p.kind).map((p) => [p.text, p.kind])).toEqual([["I guess", "unsure"], ["um", "filler"], ["you know", "filler"]]);
  });
  it("has a line to copy for every point of every script", () => {
    for (const b of B) for (const k of b.keyPoints) expect(sampleFor(fillSlots(b.script, {}), k), `${b.id}: ${k.label}`).toBeTruthy();
  });
});

describe("story retell", () => {
  const retell = (s: Story, text: string) => reportFor({ text, seconds: 15, typed: true }, { keyPoints: s.keyPoints, exact: true, limit: retellCap(s) });
  it("does not call a text about something else a story that was told", () => {
    for (const s of S) { const r = retell(s, PIZZA); expect(r.overall, s.title).toBeLessThan(50); expect(r.covered.filter((c) => c.hit).length).toBeLessThanOrEqual(1); expect(r.focus.title).not.toMatch(/Add: \d/); }
    expect(retellTitle(0, 5)).toBe("I did not hear this story");
  });
  it("lets the whole story score in full", () => { for (const s of S) { const r = retell(s, s.paragraphs.join(" ")); expect(r.covered.every((c) => c.hit), s.title).toBe(true); expect(r.overall, s.title).toBeGreaterThanOrEqual(70); } });
});

describe("filler free", () => {
  it("does not punish a run that the game itself cut short", () => {
    let cur: ReturnType<typeof rate> | undefined;
    for (let i = 0; i < 10; i++) cur = rate(cur, 3, jumpScore(5, 6), i);
    expect(cur!.r).toBeGreaterThan(1000);
    for (let i = 0, c: ReturnType<typeof rate> | undefined; i < 10; i++) { c = rate(c, 3, jumpScore(2, 40), i); expect(c.r).toBeGreaterThan(985); }
    expect(jumpScore(41, 40)).toBe(1);
    expect(CUT_SHORT).toBeGreaterThanOrEqual(25);
  });
  it("remembers both kinds of runs in order", () => {
    const s: State = { ...initialState(1), talks: [{ id: "t", at: 20, game: "filler-free", title: "", text: "we build one small tool for every clinic here", seconds: 30, wpm: 120, fillersPerMin: 0, tired: [], missed: [], scores: { clarity: 1, words: 1, grammar: 1, fluency: 1, structure: 1 }, overall: 70 }], attempts: [{ id: "a", at: 10, card: "game:filler-free", tag: "game:filler-free", skill: "fluency", kind: "game", game: "filler-free", score: 0.5, ms: 7000, level: 3 }, { id: "t", at: 20, card: "talk:filler-free", tag: "talk:polish", skill: "fluency", kind: "talk", game: "filler-free", score: 0.7, ms: 30000, level: 3 }] };
    expect(jumps(s)).toEqual([7, 30]);
  });
});

describe("other speaking games", () => {
  it("needs sentences, not only the right words, for a clear explanation", () => {
    const e = J.find((j) => j.id === "j-cash-flow")!, say = (text: string) => withGrammar(judgeExplanation(text, e), analyseTalk({ text, seconds: 20 }));
    expect(say("payments coming going water business tank timing month paid empty wages bills client late week day customer rent water tank")).toMatchObject({ verdict: "close", but: "sentences" });
    expect(say("it is about when payments come in and when bills go out of your business like water in a tank you can sell a lot and still have an empty tank because the bills come before the payments").verdict).toBe("clear");
  });
  it("hears a client's point in the learner's own words", () => {
    expect(judgeOwnWords("one clinic got twelve more bookings last month", [{ label: "Share a result", cues: ["the result was", "it saved", "went up"] }]).quality).toBe(2);
    expect(judgeOwnWords("I like pizza", [{ label: "Share a result", cues: ["the result was", "it saved", "went up"] }]).quality).toBe(0);
  });
  it("finds the line that fell out of a script", () => {
    const s = buildScript("I'm Asha. We build small tools for clinics. The first call is free."), lost = (said: string) => hardestLine(s.words, checkWords(s.words, said).marks)?.map((w) => w.core).join(" ");
    expect(lost("I'm Asha the first call is free")).toBe("We build small tools for clinics");
    expect(lost("I'm Asha we build small tools for clinics the first call is free")).toBeUndefined();
  });
});
