import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Phrase } from "@/content/schema";

/**
 * Phrase cards show the good line beside what people often say instead. A learner
 * works through one stage at a time, so length must give nothing away inside each
 * file, and neither may a big gap in length across the pack.
 */
const dir = "src/content/data/phrases";
const files = readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((name) => ({ name, items: JSON.parse(readFileSync(`${dir}/${name}`, "utf8")) as Phrase[] }));
const gap = (p: Phrase) => p.text.length - p.insteadOf.length;
/** Percent of cards won by always tapping the longer line. */
const tapLonger = (list: Phrase[]) => (100 * list.filter((p) => gap(p) > 0).length) / list.length;

describe("phrases: length does not show which line is better", () => {
  it.each(files)("$name: the good line is longer in 45 to 55% of pairs", ({ items }) => {
    expect(items.filter((p) => gap(p) === 0).map((p) => p.id)).toEqual([]);
    expect(tapLonger(items)).toBeGreaterThanOrEqual(45);
    expect(tapLonger(items)).toBeLessThanOrEqual(55);
  });

  it("small, middle and big gaps go both ways", () => {
    const all = files.flatMap((f) => f.items);
    for (const [from, to] of [[1, 9], [10, 19], [20, 200]] as const) {
      const list = all.filter((p) => Math.abs(gap(p)) >= from && Math.abs(gap(p)) <= to);
      expect(list.length).toBeGreaterThan(50);
      expect(tapLonger(list), `gaps of ${from} to ${to} characters`).toBeGreaterThanOrEqual(35);
      expect(tapLonger(list), `gaps of ${from} to ${to} characters`).toBeLessThanOrEqual(65);
    }
  });
});
