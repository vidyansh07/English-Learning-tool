import { describe, expect, it } from "vitest";
import { chunksOf } from "@/lib/speech/tts";
describe("splitting text for speech", () => {
  it("keeps every word, positions and numbers", () => {
    const t = "It costs $2,400.50 a month. That is less than one missed booking a day! Shall we start on 3 March? Yes. ".repeat(3).trim();
    const c = chunksOf(t);
    expect(c.map((x) => x.text).join("")).toBe(t);
    for (const x of c) expect(t.slice(x.at, x.at + x.text.length)).toBe(x.text);
    expect(Math.max(...c.map((x) => x.text.length))).toBeLessThan(180);
  });
  it("pauses where the client answers and skips the subject line", () => {
    const c = chunksOf("Subject: Our call today\n\nHi Priya,\nThanks for your time.\n\nShall we book it?");
    expect(c.map((x) => [x.text, x.gap])).toEqual([["Hi Priya,", 260], ["Thanks for your time.", 650], ["Shall we book it?", 0]]);
  });
  it("handles a single word and empty text", () => { expect(chunksOf("vest")).toEqual([{ text: "vest", at: 0, gap: 0 }]); expect(chunksOf(" … ")).toEqual([]); });
});
