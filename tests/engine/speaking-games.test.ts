import { describe, expect, it } from "vitest";
import jargon from "@/content/generated/jargon.json";
import words from "@/content/generated/words.json";
import type { JargonEntry, WordEntry } from "@/content/schema";
import { SLOTS, STAGES } from "@/content/schema";
import { slotsIn } from "@/content/slots";
import { checkGrammar } from "@/engine/grammar-check";
import { mentions } from "@/engine/text";
import { PITCH_TOPICS, TWISTS } from "@/components/games/speaking/pitches";
import { pickTopic, TOPICS } from "@/components/games/speaking/topics";
import { aroundFiller, bannedIn, cleanSeconds, findJargon, firstFiller, judgeExplanation, pickWords, sentenceStats } from "@/components/games/speaking/tools";

const J = jargon as unknown as JargonEntry[], W = words as unknown as WordEntry[];
const term = (id: string) => J.find((j) => j.id === id)!;

describe("topics", () => {
  it("has plenty for every stage, with real slots and clean English", () => {
    expect(TOPICS.length).toBeGreaterThanOrEqual(60);
    for (const s of STAGES) expect(TOPICS.filter((t) => t.stage === s).length).toBeGreaterThanOrEqual(5);
    expect(new Set(TOPICS.map((t) => t.text)).size).toBe(TOPICS.length);
    for (const t of TOPICS) {
      for (const slot of [...slotsIn(t.text), ...slotsIn(t.start)]) expect(SLOTS).toContain(slot);
      expect(checkGrammar(t.text), t.text).toEqual([]);
      expect(checkGrammar(t.start), t.start).toEqual([]);
    }
  });
  it("does not repeat a topic that was used lately, and always finds one", () => {
    const used = TOPICS.filter((t) => t.stage === "money").slice(1).map((t) => t.id);
    expect(pickTopic({ stage: "money", avoid: used }).id).toBe("money-1");
    expect(pickTopic({ stage: "nothing" })).toBeTruthy();
  });
});

describe("tick and talk words", () => {
  it("gives six different words, one of them a linking word, none too hard", () => {
    for (let i = 0; i < 50; i++) {
      const six = pickWords(W, 3, new Set());
      expect(six).toHaveLength(6);
      expect(new Set(six.map((w) => w.id)).size).toBe(6);
      expect(six.filter((w) => w.pos === "linker")).toHaveLength(1);
      expect(Math.max(...six.map((w) => w.level))).toBeLessThanOrEqual(3);
    }
  });
});

describe("filler free", () => {
  it("finds the first real filler and leaves normal English alone", () => {
    expect(firstFiller("what kind of clinic do you know in Perth")).toBeNull();
    expect(firstFiller("we built it and um it works")).toEqual({ word: "um", at: 4 });
    expect(firstFiller("we're fast and you know we are cheap")?.word).toBe("you know");
  });
  it("waits for one more word when a phrase could still become normal English", () => {
    expect(firstFiller("we train the owner and all", true)).toBeNull();
    expect(firstFiller("we train the owner um", true)?.word).toBe("um");
  });
  it("turns the place of the filler into seconds and shows the words around it", () => {
    expect(cleanSeconds("one plan two plans um four plans five plans six", 20)).toBe(8);
    expect(cleanSeconds("no fillers here at all", 12)).toBe(12);
    const text = "We're building it and um then we stop";
    expect(aroundFiller(text, firstFiller(text)!)).toEqual(["We're building it and", "um", "then we stop"]);
  });
});

describe("jargon taboo", () => {
  it("catches the term, a banned word and its endings, but not a half-typed word", () => {
    const e = term("j-cash-flow");
    expect(bannedIn("cash flow is about timing", e)).toBe("Cash flow");
    expect(bannedIn(`it is about ${e.taboo[0]}`, e)).toBe(e.taboo[0]);
    expect(bannedIn(`it is about ${e.taboo[0]}`, e, true)).toBeNull();
  });
  it("accepts every card's own analogy as a fair explanation, or names the banned word in it", () => {
    let fair = 0;
    for (const e of J) { const j = judgeExplanation(`${e.analogy} ${e.clientLine}`, e); if (j.verdict === "clear") fair++; else expect(["banned", "close"]).toContain(j.verdict); }
    expect(fair / J.length).toBeGreaterThan(0.6);
  });
  it("does not accept a long answer about nothing", () => {
    expect(judgeExplanation("I really do not know but it is a nice idea and everybody wants to have one in the future", term("j-cash-flow")).verdict).toBe("thin");
  });
});

describe("three listeners", () => {
  it("counts tech words without false alarms", () => {
    expect(findJargon("We reply promptly and send a report", J)).toEqual([]);
    expect(findJargon("The vector database sends it through an API", J)).toEqual(expect.arrayContaining(["Vector database", "API"]));
    expect(findJargon("The vector database sends it", J)).not.toContain("Database");
  });
  it("measures sentences, and estimates when there are no full stops", () => {
    expect(sentenceStats("It helps you. It saves time.")).toEqual({ perSentence: 3, estimated: false });
    expect(sentenceStats("it answers the phone at night and then it books the job so you can sleep because nobody has to wait").estimated).toBe(true);
  });
});

describe("pitch spinner", () => {
  it("has points for every topic and no point that any sentence would tick", () => {
    for (const t of PITCH_TOPICS) {
      expect(t.points.length).toBeGreaterThanOrEqual(3);
      for (const p of t.points) expect(p.cues.some((c) => mentions("Hello, my name is Asha and I like the weather in Melbourne", c)), `${t.id}: ${p.label}`).toBe(false);
    }
  });
  const twist = (id: string, text: string) => TWISTS.find((t) => t.id === id)!.check(text, J);
  it("checks the twists", () => {
    expect(twist("question", "We can start small. Would you like to see it on Monday")).toBe(true);
    expect(twist("question", "Would you like coffee? We build websites for clinics and we can start next week with a small test of two pages for you")).toBe(false);
    expect(twist("jargon", "It uses an API")).toBe(false);
    expect(twist("number", "It saved two hours")).toBe(true);
    expect(twist("number", "It saved time")).toBe(false);
    expect(twist("tired", "It is a very good tool")).toBe(false);
    expect(twist("thanks", "Thanks for showing me the clinic")).toBe(true);
    expect(twist("compare", "It's a bit like a rice cooker")).toBe(true);
    expect(twist("price", "It costs $900 a month")).toBe(true);
  });
});
