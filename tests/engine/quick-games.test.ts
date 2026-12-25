import { describe, expect, test } from "vitest";
import aussie from "@/content/generated/aussie.json";
import hooks from "@/content/generated/hooks.json";
import jargon from "@/content/generated/jargon.json";
import phrases from "@/content/generated/phrases.json";
import trends from "@/content/generated/trends.json";
import upgrades from "@/content/generated/upgrades.json";
import words from "@/content/generated/words.json";
import { feedPass, type FeedLib } from "@/app/(app)/feed/feed-data";
import { burrowScore, burrowWords, dailyWord, letterMarks, markGuess } from "@/components/games/quick/burrow";
import { memoryPairs, memoryScore, parFor } from "@/components/games/quick/memory";
import { rainRounds, rainScore } from "@/components/games/quick/rain";
import { ARTICLE_ITEMS, dealDeck, DECKS, deckReady, type SwipeLib } from "@/components/games/quick/swipe-decks";
import type { JargonEntry, WordEntry } from "@/content/schema";
import { addDays } from "@/engine/days";
import { articleFor } from "@/engine/grammar-check";
import { seeded } from "@/engine/random";
import type { Learner } from "@/engine/session";

const W = words as WordEntry[], J = jargon as JargonEntry[], lib = { aussie, trends } as SwipeLib;
const who: Learner = { cards: {}, ratings: {}, weakTags: ["tired:good"], now: 0 };
const rounds = Array.from({ length: 60 }, (_, i) => seeded(i));

describe("Swipe Sort", () => {
  test("every a / an card has the answer its reason explains", () => {
    const firstA = ARTICLE_ITEMS.findIndex(([w]) => w === "website"); // the list is written as: all "an", then all "a"
    ARTICLE_ITEMS.forEach(([w], i) => expect(articleFor(w.split(" ")[0]!), w).toBe(i < firstA ? "an" : "a"));
  });
  test("a round has twenty different cards from both sides, never five in a row", () => {
    for (const d of DECKS.filter((x) => deckReady(x.id, lib))) for (const rng of rounds) {
      const cards = dealDeck(d.id, lib, rng), left = cards.filter((c) => c.side === "left").length;
      expect(cards).toHaveLength(20);
      expect(new Set(cards.map((c) => c.text)).size, d.id).toBe(20);
      expect(left).toBeGreaterThan(5); expect(left).toBeLessThan(15);
    }
  });
});
describe("Memory Flip", () => {
  test("no two pairs on a board could be swapped", () => {
    for (const mode of ["twins", "opposites", "hindi", "terms"] as const) for (const rng of rounds) {
      const n = mode === "terms" ? 6 : 8, pairs = memoryPairs({ words: W, jargon: J }, mode, n, who, rng);
      expect(pairs).toHaveLength(n);
      expect(new Set(pairs.flatMap((p) => [p.a, p.b])).size).toBe(n * 2);
      if (mode !== "twins") continue;
      for (const p of pairs) for (const q of pairs) if (p !== q) expect(W.find((w) => w.id === p.id)!.synonyms.map((s) => s.word)).not.toContain(q.b);
    }
  });
  test("par is full marks and slow boards still count", () => { expect(memoryScore(parFor(6), 6)).toBe(1); expect(memoryScore(60, 6)).toBe(0.4); });
});
describe("Word Burrow", () => {
  test("marks double letters only as often as the word has them", () => {
    expect(markGuess("steel", "sleep")).toEqual(["right", "no", "right", "right", "near"]);
    expect(markGuess("eerie", "sleep")).toEqual(["near", "near", "no", "no", "no"]);
    expect(markGuess("llama", "level")).toEqual(["right", "near", "no", "no", "no"]);
    expect(letterMarks(["steel", "sleep"], "sleep")).toMatchObject({ s: "right", l: "right", t: "no", p: "right" });
  });
  test("the word of the day is stable and does not repeat before the list is used up", () => {
    const n = burrowWords(W).length, days = Array.from({ length: n }, (_, i) => addDays("2026-01-01", i));
    expect(dailyWord(W, "2027-03-04").id).toBe(dailyWord([...W].reverse(), "2027-03-04").id);
    expect(new Set(days.map((d) => dailyWord(W, d).id)).size).toBe(n);
  });
  test("finding it passes, missing it does not", () => { expect(burrowScore(["xxxxx", "sleep"], "sleep")).toBe(1); expect(burrowScore(["steel"], "sleep")).toBeLessThan(0.6); });
});
describe("Word Rain", () => {
  test("nothing that should fall is a synonym, and the first word is a catch", () => {
    for (const rng of rounds) for (const [i, r] of rainRounds(W, who, rng).entries()) {
      const twins = r.target.synonyms.map((s) => s.word);
      for (const d of r.drops) expect(twins.includes(d.text)).toBe(d.kind === "twin");
      if (!i) expect(r.drops[0]!.kind).toBe("twin");
    }
  });
  test("score", () => { const t = { caught: 9, slips: 3, seconds: 75, full: false, words: [] }; expect(rainScore(t)).toBeCloseTo(0.75); expect(rainScore({ ...t, slips: 0, full: true })).toBe(1); expect(rainScore({ ...t, caught: 0 })).toBe(0); });
});
describe("Feed", () => {
  const all = { phrases, hooks, trends, upgrades, aussie, words } as FeedLib, taste = { stages: new Set(["money" as const]), weak: [], seen: new Set<string>() };
  test("is the same for one day, shows everything once and never two of a kind in a row while kinds are left", () => {
    const a = feedPass(all, "all", taste, "2026-12-25", 0), b = feedPass(all, "all", taste, "2026-12-25", 0), c = feedPass(all, "all", taste, "2026-12-26", 0);
    expect(a.map((x) => x.key)).toEqual(b.map((x) => x.key));
    expect(a.map((x) => x.key)).not.toEqual(c.map((x) => x.key));
    expect(a.filter((x) => x.kind !== "recall")).toHaveLength(Object.values(all).reduce((t, x) => t + x.length, 0));
    const start = a.slice(0, 200).filter((x) => x.kind !== "recall");
    start.slice(1).forEach((x, i) => expect(x.kind).not.toBe(start[i]!.kind));
  });
  test("puts saved topics first and seen cards last", () => {
    const share = (cards: ReturnType<typeof feedPass>) => cards.filter((x) => x.kind === "phrase").slice(0, 20).filter((x) => x.kind === "phrase" && x.item.stage === "money").length;
    expect(share(feedPass(all, "all", taste, "2026-12-25", 0))).toBeGreaterThan(share(feedPass(all, "all", { ...taste, stages: new Set() }, "2026-12-25", 0)));
    const first = feedPass(all, "phrase", taste, "2026-12-25", 0)[0]!, again = feedPass(all, "phrase", { ...taste, seen: new Set([first.item.id]) }, "2026-12-25", 0);
    expect(again.filter((x) => x.kind !== "recall").at(-1)!.item.id).toBe(first.item.id);
  });
});
