import { describe, expect, it } from "vitest";
import { matchSpeech, mentions, numberToWords, tokens, typedMatch } from "@/engine/text";
import { rate, targetLevel, overall, expected, itemRating, RANKS } from "@/engine/rating";
import { review, recall, strength, type CardState } from "@/engine/srs";
import { addDays, dayOf, daysBetween, streak, weekOf } from "@/engine/days";
import { numberExercise, sayNumber, indianNumber, shortNumber } from "@/engine/numbers";
import { scramble, seeded, shuffle } from "@/engine/random";

const DAY = 864e5;

describe("text", () => {
  it("spells numbers the Australian way", () => {
    expect(numberToWords(105)).toBe("one hundred and five");
    expect(numberToWords(12500)).toBe("twelve thousand five hundred");
    expect(numberToWords(1200000)).toBe("one million two hundred thousand");
  });
  it("treats digits, words, contractions and spelling variants as equal", () => {
    expect(matchSpeech("It costs $2,400 a month.", "it costs two thousand four hundred dollars a month").score).toBe(1);
    expect(matchSpeech("$1.2 million", "one point two million dollars").score).toBe(1);
    expect(matchSpeech("We're organised.", "we are organized").score).toBe(1);
    expect(matchSpeech("38% more calls", "thirty eight per cent more calls").score).toBe(1);
  });
  it("marks the exact word that was missed", () => {
    const m = matchSpeech("We built an agent for a clinic", "we built agent for a clinic");
    expect(m.marks.filter((x) => x.status !== "ok").map((x) => x.word)).toEqual(["an"]);
    const v = matchSpeech("a very clear vision", "a very clear wisdom");
    expect(v.marks.at(-1)!.status).not.toBe("ok");
  });
  it("gives zero for silence", () => expect(matchSpeech("hello there", "").score).toBe(0));
  it("reports extra words", () => expect(matchSpeech("good morning", "um good morning").extra).toEqual(["um"]));
  it("forgives small typos only in longer words", () => {
    expect(typedMatch("Relieable", ["reliable"])).toBe("typo");
    expect(typedMatch("an", ["a"])).toBe("no");
    expect(typedMatch(" Outstanding! ", ["outstanding"])).toBe("exact");
  });
  it("finds phrases with simple endings but not lookalikes", () => {
    expect(mentions("we booked a call yesterday", "book")).toBe(true);
    expect(mentions("we saved them six hours a week", "six hours")).toBe(true);
    expect(mentions("planning helps", "plan")).toBe(true);
    expect(mentions("the planet is big", "plan")).toBe(false);
    expect(mentions("a reaction", "react")).toBe(false);
    expect(mentions("we went to the clinic", "two")).toBe(false);
    expect(mentions("it takes to weeks", "two weeks")).toBe(true);
    expect(mentions("we organized it", "organise")).toBe(true);
  });
  it("tokenises without losing words", () => expect(tokens("Day-to-day, we're OK — truly.")).toEqual(["day", "to", "day", "we", "are", "okay", "truly"]));
});

describe("rating", () => {
  it("goes up for right answers and down for wrong ones, more for surprises", () => {
    const easy = rate(undefined, 1, 1, 0).r, hard = rate(undefined, 5, 1, 0).r, miss = rate(undefined, 1, 0, 0).r;
    expect(hard).toBeGreaterThan(easy);
    expect(easy).toBeGreaterThan(1000);
    expect(miss).toBeLessThan(1000);
  });
  it("picks a level with roughly 65–85% expected success", () => {
    for (const r of [900, 1000, 1150, 1300, 1400]) {
      const p = expected(r, itemRating(targetLevel(r)));
      expect(p).toBeGreaterThan(0.6);
      expect(p).toBeLessThan(0.88);
    }
  });
  it("averages all eight skills", () => expect(overall({ words: { r: 1800, n: 5, at: 0 } })).toBe(1100));
  it("has rising ranks", () => RANKS.slice(1).forEach((r, i) => expect(r.min).toBeGreaterThan(RANKS[i]!.min)));
});

describe("spaced repetition", () => {
  it("spaces out right answers and brings back wrong ones", () => {
    let c: CardState | undefined, now = Date.UTC(2026, 0, 1);
    const gaps: number[] = [];
    for (let i = 0; i < 6; i++) { c = review(c, 1, 2000, "gap", now); gaps.push(c.due - now); now = c.due; }
    expect(gaps.at(-1)!).toBeGreaterThan(7 * DAY);
    expect(strength(c)).not.toBe("new");
    const again = review(c, 0, 2000, "gap", now);
    expect(again.due - now).toBeLessThan(DAY);
    expect(again.lapses).toBe(1);
  });
  it("estimates forgetting", () => {
    const c = review(review(undefined, 1, 1, "gap", 0), 1, 1, "gap", 20 * 60e3);
    expect(recall(c, c.last + 60 * DAY)).toBeLessThan(recall(c, c.last + DAY));
  });
});

describe("days and streaks", () => {
  const d = (n: number) => addDays("2026-03-02", n);
  it("handles calendar edges", () => {
    expect(addDays("2026-02-28", 1)).toBe("2026-03-01");
    expect(daysBetween("2026-04-04", "2026-04-06")).toBe(2);
    expect(weekOf("2026-03-08")).toBe("2026-03-02");
    expect(dayOf(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });
  it("counts, and does not break before today is over", () => {
    expect(streak([d(0), d(1), d(2)], d(3))).toMatchObject({ current: 3, doneToday: false });
    expect(streak([d(0), d(1)], d(3)).current).toBe(0);
  });
  it("earns a freeze after seven days and uses it", () => {
    const week = [0, 1, 2, 3, 4, 5, 6].map(d);
    expect(streak(week, d(6)).freezesLeft).toBe(1);
    expect(streak([...week, d(8)], d(8))).toMatchObject({ current: 8, freezesLeft: 0, frozen: [d(7)] });
    expect(streak([...week, d(9)], d(9)).current).toBe(1);
  });
});

describe("numbers", () => {
  it("converts Indian counting", () => {
    expect([indianNumber(250000), shortNumber(10000000), sayNumber(1250000), sayNumber(12500)]).toEqual(["2.5 lakh", "10 million", "one point two five million", "twelve thousand five hundred"]);
  });
  it("always makes answerable exercises", () => {
    const rng = seeded("numbers");
    for (let i = 0; i < 600; i++) {
      const x = numberExercise(rng, 1 + (i % 5));
      if (x.kind === "choice" || x.kind === "listen") {
        expect(x.options).toContain(x.answer);
        expect(new Set(x.options).size).toBe(x.options.length);
        expect(x.options.length).toBeGreaterThanOrEqual(2);
      }
    }
  });
});

describe("random", () => {
  it("is repeatable and never scrambles into the same order", () => {
    expect(shuffle([1, 2, 3, 4, 5], seeded("a"))).toEqual(shuffle([1, 2, 3, 4, 5], seeded("a")));
    for (let i = 0; i < 50; i++) expect(scramble(["a", "b"], seeded(i))).toEqual(["b", "a"]);
  });
});
