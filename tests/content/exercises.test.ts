import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PACKS, type PackName } from "@/content/schema";
import { checkItems, checkPack } from "@/content/rules";
import type { Library } from "@/content/load";
import { makersFrom, numberMakers } from "@/engine/makers";
import { seeded } from "@/engine/random";
import { typedMatch } from "@/engine/text";
import { buildSession, matches, type Learner } from "@/engine/session";
import { LESSONS } from "@/engine/curriculum";
import { GAMES } from "@/engine/games";
import type { Exercise } from "@/engine/types";

const read = (n: string) => JSON.parse(readFileSync(`src/content/generated/${n}.json`, "utf8")) as { id: string }[];
const lib = Object.fromEntries((Object.keys(PACKS) as PackName[]).map((n) => [n, read(n)])) as unknown as Required<Library>;
const makers = [...makersFrom(lib), ...numberMakers()];
const learner: Learner = { cards: {}, ratings: {}, weakTags: [], now: 1 };

describe("content packs", () => {
  it.each(Object.keys(PACKS) as PackName[])("%s follows every rule", (n) => expect([...checkItems(n, lib[n]), ...checkPack(n, lib[n])]).toEqual([]));
  it("scenarios use real personas", () => { const ids = new Set(lib.personas.map((p) => p.id)); expect(lib.scenarios.filter((s) => !ids.has(s.persona)).map((s) => s.id)).toEqual([]); });
});

function problems(x: Exercise): string[] {
  const out: string[] = [], low = (s: string) => s.toLowerCase();
  if (!x.prompt || !x.tagLabel || /undefined|NaN|\{[a-z]+\}|\*\*/.test(JSON.stringify(x))) out.push("broken text");
  if ("options" in x) {
    if (new Set(x.options.map(low)).size !== x.options.length) out.push(`repeated option: ${x.options.join(" | ")}`);
    if (x.options.length < 2) out.push("too few options");
    if ("answer" in x && !x.options.includes(x.answer)) out.push("answer is not an option");
    if ("answers" in x && !x.answers.every((a) => x.options.includes(a))) out.push("an answer is not an option");
  }
  if (x.kind === "type" && x.answers.some((a) => typedMatch(a, x.answers) !== "exact")) out.push("typed answer never matches itself");
  if (x.kind === "order" && [...x.words].sort().join() !== x.sentence.replace(/[.!?]$/, "").split(/\s+/).sort().join()) out.push("words do not build the sentence");
  if (x.kind === "fix" && !x.wrong.includes(x.badPart)) out.push("bad part missing");
  if (x.kind === "match") { if (x.pairs.length < 3) out.push("too few pairs"); if (new Set(x.pairs.flatMap((p) => [low(p.left), low(p.right)])).size !== x.pairs.length * 2) out.push("match has repeats"); }
  if (x.kind === "passage" && x.parts.filter((p) => "answer" in p).length < 5) out.push("too few gaps");
  return out;
}

describe("exercises", () => {
  it("every maker builds valid exercises", () => {
    const rng = seeded("all"), bad: string[] = [];
    for (const m of makers) for (let i = 0; i < (m.kind === "match" ? 25 : 3); i++) for (const p of problems(m.make(rng))) bad.push(`${m.card} ${m.kind}: ${p}`);
    expect([...new Set(bad)]).toEqual([]);
  });
  it("cards are unique per exercise type", () => {
    const seen = new Set<string>(), twice: string[] = [];
    for (const m of makers) { const k = `${m.card}/${m.kind}`; if (seen.has(k)) twice.push(k); seen.add(k); }
    expect(twice).toEqual([]);
  });
  it.each(LESSONS.filter((l) => l.filter).map((l) => [l.id, l] as const))("lesson %s has enough material", (_, l) => {
    const usable = new Set(makers.filter((m) => matches(m, l.filter)).map((m) => m.card)).size;
    expect(usable).toBeGreaterThanOrEqual(l.count!);
    expect(buildSession(makers, { count: l.count!, filter: l.filter }, learner, seeded(l.id))).toHaveLength(l.count!);
  });
  it.each(GAMES.filter((g) => g.type === "queue").map((g) => [g.id, g] as const))("game %s fills a round", (_, g) => {
    const s = buildSession(makers, { count: g.count!, filter: g.filter }, learner, seeded(g.id));
    expect(s).toHaveLength(g.count!);
  });
  it("mixes skills and avoids the same point twice in a row in a daily mix", () => {
    const s = buildSession(makers, { count: 14 }, learner, seeded("mix"));
    expect(new Set(s.map((x) => x.skill)).size).toBeGreaterThanOrEqual(4);
    expect(s.filter((x, i) => i && x.tag === s[i - 1]!.tag).length).toBeLessThanOrEqual(1);
    expect(new Set(s.map((x) => x.card)).size).toBe(14);
  });
  it("puts due cards and weak points first, and respects no-mic and no-audio", () => {
    const some = makers.filter((m) => m.skill === "articles").slice(0, 6);
    const cards = Object.fromEntries(some.map((m) => [m.card, { due: 5, s: 1, d: 5, reps: 1, lapses: 0, state: 2, steps: 0, last: 0 }]));
    const s = buildSession(makers, { count: 10 }, { ...learner, cards, now: 10, noMic: true, noAudio: true }, seeded("due"));
    expect(s.filter((x) => x.card in cards).length).toBeGreaterThanOrEqual(3);
    expect(s.filter((x) => ["say", "listen", "dictation"].includes(x.kind) && !x.card.startsWith("num:"))).toEqual([]);
    const review = buildSession(makers, { count: 20, dueOnly: true }, { ...learner, cards, now: 10 }, seeded("r"));
    expect(review.every((x) => x.card in cards)).toBe(true);
  });
});

describe("model answers", () => {
  it("never lose points for fillers in the app's own scorecard", async () => {
    const { analyseTalk } = await import("@/engine/speech");
    const { fillSlots } = await import("@/content/slots");
    const bad: string[] = [];
    for (const [id, text] of [...lib.blueprints.map((b) => [b.id, fillSlots(b.script)]), ...lib.exam.map((x) => [x.id, x.modelAnswer])] as [string, string][]) {
      const r = analyseTalk({ text, seconds: text.split(/\s+/).length / 2.3 });
      if (r.fillers.length) bad.push(`${id} filler: ${r.fillers.map((f) => f.word)}`);
      for (const c of r.corrections) bad.push(`${id} "${c.wrong}" → "${c.right}"`);
    }
    expect(bad).toEqual([]);
  });
});

describe("offline grammar check", () => {
  it("finds no mistakes in the library's correct English", async () => {
    const { checkGrammar } = await import("@/engine/grammar-check");
    const { fillSlots } = await import("@/content/slots");
    const right = [
      ...lib.phrases.map((p) => p.text), ...lib.words.flatMap((w) => w.examples.map((e) => e.text.replace(/\*\*/g, ""))), ...lib.stories.flatMap((s) => s.paragraphs),
      ...lib.grammar.flatMap((g) => [...g.right, ...g.wrongRight.map((w) => w.right), ...g.drills.flatMap((d) => (d.kind === "fix" ? [d.right] : d.kind === "order" ? [d.sentence] : [d.text.replace("___", d.answer === "–" ? "" : d.answer).replace(/ {2}/g, " ")]))]),
      ...lib.passages.map((p) => p.text.replace(/\[\[–\]\] ?/g, "").replace(/\[\[(.+?)\]\]/g, "$1")), ...lib.jargon.flatMap((j) => [j.plain, j.clientLine, j.analogy]), ...lib.hooks.map((h) => h.strong), ...lib.rewrites.flatMap((r) => Object.values(r.versions)),
      ...lib.sounds.flatMap((s) => s.sentences), ...lib.stress.map((s) => s.sentence), ...lib.scenarios.flatMap((s) => s.turns.flatMap((t) => [t.client, t.options.find((o) => o.quality === 2)!.text])), ...lib.blueprints.flatMap((b) => [fillSlots(b.script), ...b.swaps.map((x) => fillSlots(x.strong))]),
    ];
    const show = (t: string) => checkGrammar(t).map((c) => `"${c.wrong}" → "${c.right}" in: ${t.slice(Math.max(0, c.index - 30), c.index + 50)}`);
    expect(right.length).toBeGreaterThan(3000);
    expect(right.flatMap(show)).toEqual([]);
    // The same sentences as speech-to-text returns them: no punctuation, no capitals except "I".
    const spoken = right.map((t) => t.replace(/[.,!?;:"()–—]/g, " ").replace(/\s+/g, " ").trim().split(" ").map((w) => (/^I('|$)/.test(w) || /^[A-Z]{2,}/.test(w) ? w : w.toLowerCase())).join(" "));
    const wrong = spoken.flatMap(show);
    if (wrong.length) console.log(wrong.join("\n"));
    // Joined sentences can look odd without full stops, so a handful of alarms in thousands is the most we accept.
    expect(wrong.length).toBeLessThanOrEqual(6);
  });
  it("catches many of the library's typical mistakes", async () => {
    const { checkGrammar } = await import("@/engine/grammar-check");
    const wrong = lib.grammar.flatMap((g) => [...g.wrongRight.map((w) => w.wrong), ...g.drills.flatMap((d) => (d.kind === "fix" ? [d.wrong] : []))]);
    const caught = wrong.filter((t) => checkGrammar(t).length).length;
    console.log(`offline check: ${caught} of ${wrong.length} typical mistakes`);
    expect(caught / wrong.length).toBeGreaterThan(0.2);
  });
});
