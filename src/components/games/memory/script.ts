/** Cuts a script into words and chunks, and decides which words fade in which round. */
import { articleFor } from "@/engine/grammar-check";
import { seeded } from "@/engine/random";
import { matchSpeech, same, tokens } from "@/engine/text";

export type WordKind = "small" | "power" | "key" | "plain";
export type Mark = "ok" | "close" | "missing";
export interface Word { i: number; /** Punctuation before, the word, punctuation after. */ pre: string; core: string; post: string; toks: string[]; kind: WordKind; /** First word of a new paragraph. */ para: boolean }
export interface Script { text: string; words: Word[]; chunks: Word[][]; /** Word indexes hidden from round 2 and from round 3 on. */ quarter: Set<number>; half: Set<number> }

export const ROUNDS = [
  { title: "Read it aloud", line: "Listen first if you like. Then read the lines in your own voice.", short: "Read" },
  { title: "A quarter has gone", line: "Some strong words are hidden. Say every word anyway.", short: "Quarter" },
  { title: "Half has gone", line: "Now a, an and the are hidden too. Say them all.", short: "Half" },
  { title: "First letters only", line: "Each letter is a hint. Let your mouth remember the rest.", short: "Letters" },
  { title: "From memory", line: "Look up, breathe, and say the whole thing. Words appear as you say them.", short: "Memory" },
] as const;
export const LAST_ROUND = ROUNDS.length;

const PLAIN = new Set("i you he she it we they me him us them my your his her its our their this that these those there here and or but so if then than as at by for from in into of off on onto out over to up with about not no do does did have has had am is are was were be been being can could will would should may might must just also too very let us what which who when where why how all any some each every one more most much many cannot don't".split(" "));
const isSmall = (toks: string[]) => toks.length === 1 && (toks[0] === "a" || toks[0] === "an" || toks[0] === "the");

/** "$5 million" and "10 per cent" are said, heard and hidden as one word. */
const glue = (s: string) => s.replace(/\bper cent\b/gi, (m) => m.replace(" ", "\u00a0")).replace(/(\$?\d[\d,.]*) (?=(?:thousand|million|billion|per\u00a0cent)\b)/gi, "$1\u00a0");

export function buildScript(raw: string, powerWords: string[] = []): Script {
  const text = raw.replace(/\r/g, "").trim();
  const words: Word[] = [], sentenceStart: number[] = [];
  let newSentence = true;
  for (const para of glue(text).split(/\n+/)) {
    let first = true;
    for (const piece of para.split(/[ \t]+/).filter(Boolean)) {
      const m = piece.match(/^([^\p{L}\p{N}$]*)(.*?)([^\p{L}\p{N}%]*)$/u)!;
      const toks = tokens(piece.replace(/\u00a0/g, " "));
      if (newSentence || first) sentenceStart.push(words.length);
      words.push({ i: words.length, pre: m[1]!, core: m[2]!, post: m[3]!, toks, kind: !toks.length || toks.every((t) => PLAIN.has(t)) ? "plain" : isSmall(toks) ? "small" : "key", para: first && words.length > 0 });
      newSentence = /[.!?]["'”’)]*$/.test(piece);
      first = false;
    }
  }
  for (const phrase of powerWords) {
    const p = tokens(phrase);
    const at = words.findIndex((_, i) => { const run: string[] = []; for (let k = i; run.length < p.length && k < words.length; k++) run.push(...words[k]!.toks); return p.length > 0 && p.every((t, k) => run[k] === t); });
    if (at < 0) continue;
    for (let k = at, n = 0; n < p.length && k < words.length; k++) { n += words[k]!.toks.length; if (words[k]!.kind === "key") words[k]!.kind = "power"; }
  }
  const { quarter, half } = fade(words, text);
  return { text, words, chunks: chunk(words, [...new Set(sentenceStart)]), quarter, half };
}

/** One to three sentences at a time: short enough to hold in your head. */
function chunk(words: Word[], starts: number[]): Word[][] {
  if (words.length <= 38) return [words];
  const sentences = starts.map((s, i) => words.slice(s, starts[i + 1] ?? words.length)).filter((s) => s.length);
  const out: Word[][] = [];
  let cur: Word[] = [], count = 0;
  for (const s of sentences) {
    if (cur.length && (count === 3 || cur.length + s.length > 34)) { out.push(cur); cur = []; count = 0; }
    cur = [...cur, ...s]; count++;
  }
  const last = out.at(-1);
  if (last && cur.length < 7 && last.length + cur.length <= 42) out[out.length - 1] = [...last, ...cur]; else if (cur.length) out.push(cur);
  return out;
}

/** Power words fade first, then other content words, spread out so that no line disappears at once. */
function fade(words: Word[], seed: string): { quarter: Set<number>; half: Set<number> } {
  const rng = seeded(seed);
  const keys = words.filter((w) => w.kind === "power" || w.kind === "key").map((w) => ({ i: w.i, rank: (w.kind === "power" ? 0 : 1) + rng() * 0.9 })).sort((a, b) => a.rank - b.rank).map((x) => x.i);
  const take = (from: Set<number>, n: number) => {
    const set = new Set(from);
    for (const gap of [2, 1, 0]) for (const i of keys) {
      if (set.size >= n) return set;
      if (!set.has(i) && Array.from({ length: gap }, (_, k) => k + 1).every((d) => !set.has(i - d) && !set.has(i + d))) set.add(i);
    }
    return set;
  };
  const quarter = take(new Set(), Math.max(1, Math.round(keys.length * 0.25)));
  const half = take(quarter, Math.max(2, Math.round(keys.length * 0.5)));
  for (const w of words) if (w.kind === "small") half.add(w.i);
  return { quarter, half };
}

export type Look = "show" | "letter" | "gap";
export function lookOf(s: Script, w: Word, round: number): Look {
  if (round <= 1 || !w.toks.length) return "show";
  if (round === 2) return s.quarter.has(w.i) ? "gap" : "show";
  if (round === 3) return s.half.has(w.i) ? "gap" : "show";
  if (round === 4) return w.kind === "small" ? "gap" : "letter"; // the letter of a small word would give it away
  return "gap";
}

/* ---------- Checking ---------- */
export const plainText = (words: Word[]) => words.map((w) => `${w.para ? "\n" : ""}${w.pre}${w.core}${w.post}`).join(" ").replace(/ \n/g, "\n").replace(/\u00a0/g, " ");

export interface Check { marks: Map<number, Mark>; /** 0–1, counted by word. */ score: number; hit: number; total: number; small: { hit: number; total: number; missed: string[] } }

export function checkWords(words: Word[], heard: string): Check {
  const flat = words.flatMap((w) => w.toks), found = matchSpeech(flat.join(" "), heard).marks;
  const marks = new Map<number, Mark>();
  let at = 0;
  for (const w of words) {
    if (!w.toks.length) continue;
    const mine = found.slice(at, at + w.toks.length).map((m) => m.status);
    at += w.toks.length;
    marks.set(w.i, mine.includes("missing") ? "missing" : mine.includes("close") ? "close" : "ok");
  }
  const all = [...marks.values()], hit = all.filter((m) => m !== "missing").length;
  const small = words.filter((w) => w.kind === "small"), missed = small.filter((w) => marks.get(w.i) !== "ok");
  const after = (w: Word) => { const next = words.find((x) => x.i === w.i + 1); return `${w.core.toLowerCase()}${next ? ` ${next.core}` : ""}`; };
  return { marks, score: all.length ? all.reduce((s, m) => s + (m === "ok" ? 1 : m === "close" ? 0.6 : 0), 0) / all.length : 0, hit, total: all.length, small: { hit: small.length - missed.length, total: small.length, missed: missed.map(after) } };
}

/** The sentence that lost the most words, or null when nothing much fell out. */
export function hardestLine(words: Word[], marks: Map<number, Mark>): Word[] | null {
  const lines: Word[][] = [[]];
  for (const w of words) { lines.at(-1)!.push(w); if (/[.!?]/.test(w.post)) lines.push([]); }
  const lost = (l: Word[]) => l.filter((w) => marks.get(w.i) === "missing").length;
  const worst = lines.filter((l) => l.length).sort((a, b) => lost(b) / b.length - lost(a) / a.length || lost(b) - lost(a))[0];
  return worst && lost(worst) >= 2 ? worst : null;
}

/**
 * Follows the voice while it is still speaking. Unlike matchSpeech it never jumps back, so
 * words that have lit up stay lit.
 */
export function follow(words: Word[], heard: string): { lit: Set<number>; ended: boolean } {
  const flat = words.flatMap((w) => w.toks.map((t) => ({ t, i: w.i })));
  const seen = new Set<number>(), h = tokens(heard);
  let p = 0;
  for (const x of h) {
    const reach = p + (x.length > 5 ? 22 : x.length > 3 ? 7 : 3);
    for (let k = p; k < Math.min(flat.length, reach); k++) if (same(flat[k]!.t, x)) { seen.add(k); p = k + 1; break; }
  }
  const lit = new Set<number>();
  let k = 0;
  for (const w of words) { if (w.toks.length && w.toks.every((_, n) => seen.has(k + n))) lit.add(w.i); k += w.toks.length; }
  return { lit, ended: flat.length > 0 && p >= flat.length && seen.size >= flat.length * 0.6 };
}

/* ---------- a, an, the ---------- */
export interface SmallGap { word: Word; answer: "a" | "an" | "the"; next: string }
export function smallGaps(s: Script, max = 12): SmallGap[] {
  const all = s.words.filter((w) => w.kind === "small").map((w) => ({ word: w, answer: w.toks[0] as SmallGap["answer"], next: s.words[w.i + 1]?.core ?? "" }));
  return all.slice(0, max);
}
export function whySmall(g: SmallGap, picked: string): string {
  if (g.answer !== "the" && picked !== "the") return articleFor(g.next) === "an" ? `"${g.next}" starts with a vowel sound, so it takes "an".` : `"${g.next}" does not start with a vowel sound, so it takes "a".`;
  if (g.answer === "the") return `The script says "the ${g.next}". Use "the" when your listener knows which one you mean.`;
  return `The script says "${g.answer} ${g.next}". Use "a" or "an" for one of many, or something new to your listener.`;
}
