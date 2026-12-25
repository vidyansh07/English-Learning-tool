import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { TrendWord } from "@/content/schema";

/** In "which line is better" cards, the length of a line must not give the answer away. */
const PACKS = { hooks: ["strong", "weak"], trends: ["fresherExample", "tiredExample"], jargon: ["clientLine", "confusing"] } as const;
type Item = Record<string, string> & { id: string };
/** Games show cards near the learner's level, and lessons filter by topic, so those groups must be balanced as well. */
const GROUPS = { hooks: ["level", "domain"], trends: [], jargon: ["level", "category"] } as const;
const files = (pack: string) => readdirSync(`src/content/data/${pack}`).filter((f) => f.endsWith(".json")).map((f) => [f, JSON.parse(readFileSync(`src/content/data/${pack}/${f}`, "utf8")) as Item[]] as const);
const percent = (hits: number, all: number) => (100 * hits) / all;

describe.each(Object.entries(PACKS))("%s", (pack, [good, weak]) => {
  const gap = (x: Item) => x[good]!.length - x[weak]!.length, all = files(pack).flatMap(([, items]) => items);
  const longer = (items: Item[]) => percent(items.filter((x) => gap(x) > 0).length, items.length);
  it("the better line is the longer one about half the time", () => {
    expect(all.filter((x) => gap(x) === 0).map((x) => x.id)).toEqual([]);
    expect(longer(all)).toBeGreaterThanOrEqual(45);
    expect(longer(all)).toBeLessThanOrEqual(55);
  });
  it.each(files(pack))("%s is balanced too", (_, items) => {
    expect(longer(items)).toBeGreaterThanOrEqual(35);
    expect(longer(items)).toBeLessThanOrEqual(65);
  });
  it("each level and topic with ten or more cards is balanced", () => {
    const uneven = GROUPS[pack as keyof typeof GROUPS].flatMap((key) => [...new Set(all.map((x) => x[key]!))].map((v) => ({ group: `${key} ${v}`, items: all.filter((x) => x[key] === v) })))
      .filter((g) => g.items.length >= 10 && (longer(g.items) < 35 || longer(g.items) > 65)).map((g) => g.group);
    expect(uneven).toEqual([]);
  });
  it("small and large differences go both ways", () => {
    const big = all.filter((x) => Math.abs(gap(x)) >= 25), small = all.filter((x) => Math.abs(gap(x)) < 15);
    for (const group of [big, small]) {
      expect(group.length).toBeGreaterThanOrEqual(15);
      expect(longer(group)).toBeGreaterThanOrEqual(35);
      expect(longer(group)).toBeLessThanOrEqual(65);
    }
  });
  it("no single length limit gives the answer away", () => {
    // Rule under test: take the longer line up to a limit, and the shorter one above it (or the reverse).
    const best = Math.max(...Array.from({ length: 200 }, (_, limit) => percent(all.filter((x) => (gap(x) > 0) === (Math.max(x[good]!.length, x[weak]!.length) <= limit)).length, all.length)).map((p) => Math.max(p, 100 - p)));
    expect(best).toBeLessThanOrEqual(67);
  });
});

describe("internet words", () => {
  const all = files("trends").flatMap(([, items]) => items as unknown as TrendWord[]);
  const uses = (line: string, word: string) => line.toLowerCase().includes(word.toLowerCase().replace(/e$/, ""));
  it("every tired line shows its word", () => expect(all.filter((t) => !uses(t.tiredExample, t.word)).map((t) => t.id)).toEqual([]));
  it("looking for the tired word is not enough: about a third of the fresher lines use it too", () => {
    const share = percent(all.filter((t) => uses(t.fresherExample, t.word)).length, all.length);
    expect(share).toBeGreaterThanOrEqual(25);
    expect(share).toBeLessThanOrEqual(45);
  });
});
