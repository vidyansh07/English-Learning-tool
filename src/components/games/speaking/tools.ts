/** Small text tools for the speaking games. Everything here is a rough check on a rough transcript. */
import type { JargonEntry, KeyPoint, WordEntry } from "@/content/schema";
import { shuffle, type Rng } from "@/engine/random";
import { analyseTalk, type TalkReport } from "@/engine/speech";
import { mentions, tokens } from "@/engine/text";
import type { State } from "@/store/state";

/* ---------- Words for Tick & Talk ---------- */
/** Five varied words plus one linking word, none harder than `cap`. Words the learner has met come up more often. */
export function pickWords(all: WordEntry[], cap: number, met: ReadonlySet<string>, avoid: ReadonlySet<string> = new Set(), rng: Rng = Math.random): WordEntry[] {
  const score = new Map(all.map((w) => [w.id, rng() + (met.has(w.id) ? 0.3 : 0) - (avoid.has(w.id) ? 2 : 0)]));
  const pool = all.filter((w) => w.level <= cap).sort((a, b) => score.get(b.id)! - score.get(a.id)!);
  const out: WordEntry[] = [], tired = new Set<string>();
  const take = (n: number, ...pos: WordEntry["pos"][]) => {
    for (const w of pool) {
      if (n <= 0) return;
      if (!pos.includes(w.pos) || out.includes(w) || w.replaces.some((r) => tired.has(r))) continue;
      out.push(w); w.replaces.forEach((r) => tired.add(r)); n--;
    }
  };
  take(2, "adjective"); take(1, "verb"); take(1, "noun"); take(1, "adverb", "verb");
  take(5 - out.length, "adjective", "verb", "noun", "adverb");
  const mixed = shuffle(out, rng);
  take(1, "linker");
  return [...mixed, ...out.filter((w) => w.pos === "linker")];
}

/* ---------- Jargon ---------- */
/** "LLM (large language model)" → LLM, large language model. */
export function termNames(term: string): string[] {
  const m = term.match(/^(.+?)\s*\((.+)\)$/);
  return m ? [m[1]!, m[2]!] : [term];
}
export const shortTerm = (term: string) => termNames(term)[0]!;

/** The phrase itself or its plural, and nothing looser: "prompt" must not match "promptly". */
function says(toks: string[], phrase: string): boolean {
  const p = tokens(phrase);
  return p.length > 0 && toks.some((_, i) => p.every((w, k) => toks[i + k] === w || (k === p.length - 1 && toks[i + k] === `${w}s`)));
}
/** In the pack, but any client uses these words too. */
const EVERYDAY = new Set(["report", "roster", "lead", "support worker", "progress note", "real-time", "revenue"]);
/** Common tech words that have no card of their own. */
const EXTRA = ["algorithm", "machine learning", "neural network", "server", "endpoint", "framework", "parameter", "json", "microservice", "middleware", "software stack", "tech stack", "infrastructure", "analytics", "end to end"];
export function findJargon(text: string, entries: readonly JargonEntry[]): string[] {
  const toks = tokens(text), out = new Set<string>();
  for (const e of entries) { const names = termNames(e.term); if (!EVERYDAY.has(e.term.toLowerCase()) && names.some((n) => says(toks, n))) out.add(names[0]!); }
  for (const x of EXTRA) if (says(toks, x)) out.add(x);
  const all = [...out];
  return all.filter((t) => !all.some((o) => o !== t && o.toLowerCase().includes(t.toLowerCase()))); // "database" is part of "vector database"
}

/** The first forbidden word found, or null. The term itself is forbidden too. `open` = the last word may still be growing. */
export function bannedIn(text: string, entry: JargonEntry, open = false): string | null {
  let toks = tokens(text);
  if (open && /[a-z0-9]$/i.test(text)) toks = toks.slice(0, -1);
  const names = termNames(entry.term).find((n) => says(toks, n));
  if (names) return names;
  return entry.taboo.find((t) => mentions(toks, t) || (t.length >= 6 && !t.includes(" ") && toks.some((w) => w.startsWith(t)))) ?? null;
}

const STOP = new Set("about after again against also always another anything around away back because been before being below between both came come could does doing done down each else even every from gets give goes going have having here into itself just keep know less like little look made make makes many mean might more most much must need never next only other over part people really same say says should since some someone something still such take than that their them then there these they thing things think this those through time times told under until used uses using very want wants well were what when where which while will with without work works would you're your yours".split(" "));
/** Words that carry the meaning, without grammar words. */
export function keywords(text: string, skip: readonly string[] = []): string[] {
  const no = new Set(skip.flatMap((s) => tokens(s)));
  return [...new Set(tokens(text).filter((w) => w.length > 3 && !STOP.has(w) && !no.has(w)))];
}
export const COMPARE: KeyPoint = { label: "A comparison", cues: ["it's like", "is like", "bit like", "are like", "works like", "just like", "imagine", "think of", "picture", "as if", "similar to", "the same as"] };
export const hasComparison = (text: string) => { const t = tokens(text); return COMPARE.cues.some((c) => mentions(t, c)); };
/** The points of a clear explanation, built from the term's own card. */
export function explainPoints(e: JargonEntry): KeyPoint[] {
  const skip = [e.term, ...e.taboo];
  return [
    { label: "The main idea", cues: keywords(`${e.plain} ${e.analogy}`, skip).slice(0, 24) },
    COMPARE,
    { label: "Why it helps", cues: ["so you", "so your", "so that", "helps", "save", "means", "because", "you can", "instead of", "fewer", "faster", "cheaper"] },
  ];
}

export type Verdict = "clear" | "close" | "thin" | "banned";
export interface Judged { verdict: Verdict; score: number; banned: string | null; hits: string[]; words: number; /** What stands between the right words and a clear explanation. */ but?: "sentences" | "slips" }
/** Offline check of an explanation: long enough, nothing banned, and close to the real meaning. */
export function judgeExplanation(text: string, e: JargonEntry): Judged {
  const toks = tokens(text), banned = bannedIn(text, e);
  const hits = keywords(`${e.plain} ${e.analogy} ${e.clientLine}`, [e.term, ...e.taboo]).filter((k) => mentions(toks, k));
  if (banned) return { verdict: "banned", score: 0, banned, hits, words: toks.length };
  const verdict: Verdict = toks.length < 12 || !hits.length ? "thin" : hits.length >= 3 && toks.length >= 18 ? "clear" : "close";
  return { verdict, score: { clear: 1, close: 0.7, thin: 0.3, banned: 0 }[verdict], banned, hits, words: toks.length };
}

/** The right words are not a clear explanation yet: it also needs sentences somebody can follow. */
export const withGrammar = (j: Judged, r: Pick<TalkReport, "scores" | "corrections">): Judged => (j.verdict === "clear" && r.scores.grammar < 45 ? { ...j, verdict: "close", score: 0.7, but: r.corrections.length ? "slips" : "sentences" } : j);

/* ---------- Sentences ---------- */
/** Speech-to-text often leaves out full stops. Then we split at joining words and call it an estimate. */
export function sentenceStats(text: string): { perSentence: number; estimated: boolean } {
  const count = tokens(text).length;
  if (!count) return { perSentence: 0, estimated: false };
  const marked = text.split(/[.!?]+(?:\s|$)/).filter((x) => x.trim()).length;
  if (marked > 1 || count <= 14 || /[.!?]\s*$/.test(text)) return { perSentence: Math.round(count / marked), estimated: false };
  const joints = text.match(/\b(?:and then|and so|so that|so|but|then|because|and (?=(?:it|we|you|they|i|he|she|the|this|that|if|when)\b))/gi)?.length ?? 0;
  return { perSentence: Math.round(count / (joints + 1)), estimated: true };
}

/* ---------- Fillers ---------- */
export interface FillerHit { word: string; /** Spoken words before it. */ at: number }
/**
 * `open` = the speaker is not finished. "You know" or "and all" at the very end may still turn into
 * "you know the clinic" or "and all the staff", so those wait for one more word.
 */
export function firstFiller(text: string, open = false): FillerHit | null {
  const toks = tokens(text), heard = (part: string[]) => analyseTalk({ text: part.join(" "), seconds: 60 }).fillers.map((f) => f.word);
  const found = heard(toks).map((f) => f.split(" "));
  for (let i = 0; i < toks.length; i++) for (const f of found) {
    const end = i + f.length;
    if (!f.every((w, k) => toks[i + k] === w)) continue;
    if (open && end === toks.length && (f.length > 1 || f[0] === "ah")) continue;
    if (heard(toks.slice(Math.max(0, i - 1), end + 1)).includes(f.join(" "))) return { word: f.join(" "), at: i };
  }
  return null;
}
/** Seconds spoken before the first filler, worked out from its place in the text. */
export function cleanSeconds(text: string, seconds: number): number {
  const hit = firstFiller(text);
  return Math.round(hit ? seconds * (hit.at / Math.max(1, tokens(text).length)) : seconds);
}
/**
 * The game stops at the first filler, so most runs are cut short by design. One "um" in ten seconds is not a bad talk:
 * a run under this many words is a jump with a length, not a talk with a score.
 */
export const CUT_SHORT = 40;
/** 0–1 against your own best. An early "um" is what the game is for, so it hardly lowers the rating. */
export const jumpScore = (clean: number, best: number) => Math.min(1, 0.35 + 0.65 * (clean / Math.max(20, best)));
/** Filler-free seconds of every spoken run, oldest first. Typed runs have no pace, so they do not count. */
export const jumps = (s: Pick<State, "talks" | "attempts">): number[] => [
  ...s.talks.filter((t) => t.game === "filler-free" && t.wpm > 0).map((t) => ({ at: t.at, sec: cleanSeconds(t.text, t.seconds) })),
  ...s.attempts.filter((a) => a.game === "filler-free" && a.kind === "game").map((a) => ({ at: a.at, sec: Math.round(a.ms / 1000) })),
].sort((a, b) => a.at - b.at).map((x) => x.sec);
/** The words just before and after a filler, as they were written. */
export function aroundFiller(text: string, hit: FillerHit): [before: string, filler: string, after: string] {
  const words = text.trim().split(/\s+/), n = hit.word.split(" ").length;
  let i = 0;
  for (let seen = 0; i < words.length && seen < hit.at; i++) seen += tokens(words[i]!).length; // "we're" is one written word but two spoken ones
  return [words.slice(Math.max(0, i - 7), i).join(" "), words.slice(i, i + n).join(" "), words.slice(i + n, i + n + 4).join(" ")];
}
