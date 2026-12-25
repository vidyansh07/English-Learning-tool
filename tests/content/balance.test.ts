import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Blueprint, Hook, JargonEntry, Phrase, TrendWord } from "@/content/schema";
import { fillSlots } from "@/content/slots";

/**
 * "Which line is better?" cards show one good line and one weak line. If the good
 * line is usually the longer one, a learner can score well by looking at the
 * length and never reading. So length must tell them nothing.
 */
type Pair = { good: string; weak: string };
type File<T> = { name: string; items: T[] };

const read = <T>(pack: string): File<T>[] => {
  const dir = `src/content/data/${pack}`;
  return readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((name) => ({ name, items: JSON.parse(readFileSync(`${dir}/${name}`, "utf8")) as T[] }));
};
const pairsOf = <T>(files: File<T>[], pairs: (item: T) => Pair[]) => files.flatMap((f) => f.items.flatMap(pairs));

/** How many good lines "always tap the longer line" finds, in percent. Equal lengths are a coin flip. */
const tapLonger = (pairs: Pair[]) => {
  const hits = pairs.reduce((n, p) => n + (p.good.length > p.weak.length ? 1 : p.good.length === p.weak.length ? 0.5 : 0), 0);
  return Math.round((1000 * hits) / pairs.length) / 10;
};

const swaps = (b: Blueprint): Pair[] => b.swaps.map((s) => ({ good: fillSlots(s.strong), weak: fillSlots(s.weak) }));
const blueprints = read<Blueprint>("blueprints");
const packs: Record<string, Pair[]> = {
  "blueprint swaps": pairsOf(blueprints, swaps),
  phrases: pairsOf(read<Phrase>("phrases"), (p) => [{ good: p.text, weak: p.insteadOf }]),
  hooks: pairsOf(read<Hook>("hooks"), (h) => [{ good: h.strong, weak: h.weak }]),
  trends: pairsOf(read<TrendWord>("trends"), (t) => [{ good: t.fresherExample, weak: t.tiredExample }]),
  jargon: pairsOf(read<JargonEntry>("jargon"), (j) => [{ good: j.clientLine, weak: j.confusing }]),
};

describe("the better line is not simply the longer one", () => {
  it.each(Object.keys(packs))("%s: the good line is longer about half the time", (pack) => {
    const pairs = packs[pack]!;
    expect(pairs.length).toBeGreaterThan(20);
    expect(tapLonger(pairs)).toBeGreaterThanOrEqual(40);
    expect(tapLonger(pairs)).toBeLessThanOrEqual(60);
  });

  it("every blueprint file is balanced too (35 to 65%)", () => {
    const uneven = blueprints.map((f) => ({ file: f.name, percent: tapLonger(f.items.flatMap(swaps)) })).filter((f) => f.percent < 35 || f.percent > 65);
    expect(uneven).toEqual([]);
  });

  it("blueprint swaps: a big difference in length is no clue either", () => {
    const big = packs["blueprint swaps"]!.filter((p) => Math.abs(p.good.length - p.weak.length) >= 20);
    expect(big.length).toBeGreaterThan(50);
    expect(tapLonger(big)).toBeGreaterThanOrEqual(40);
    expect(tapLonger(big)).toBeLessThanOrEqual(60);
  });
});
