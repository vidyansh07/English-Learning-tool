/** Offline scorecard for free speech. Works on a rough speech-to-text transcript. */
import type { KeyPoint } from "@/content/schema";
import { mentions, tokens } from "./text";
import { checkGrammar, type Correction } from "./grammar-check";

/** Tired words and stronger choices. Keys are what we count; values are what the coach offers. */
export const TIRED: Record<string, string[]> = {
  good: ["reliable", "effective", "solid"], nice: ["thoughtful", "polished", "welcoming"], very: ["(drop it, or use one strong word)"], really: ["(drop it)", "genuinely"], big: ["major", "significant", "large-scale"], thing: ["feature", "step", "result"], things: ["features", "steps", "results"], stuff: ["tasks", "details", "content"], bad: ["weak", "costly", "unreliable"], easy: ["simple", "effortless", "straightforward"], hard: ["demanding", "complex", "challenging"], important: ["essential", "critical", "central"], amazing: ["impressive", "outstanding", "striking"], great: ["excellent", "outstanding", "first-rate"], basically: ["(drop it)", "in short"], actually: ["(drop it)", "in fact"], lots: ["dozens", "plenty", "a range"], fast: ["rapid", "same-day", "within minutes"], best: ["strongest", "most effective", "leading"], improve: ["raise", "sharpen", "strengthen"], help: ["support", "guide", "free up time"], problem: ["bottleneck", "gap", "obstacle"], different: ["distinct", "tailored", "fresh"],
};
const ALLOW = { good: 1, great: 1, help: 2, best: 1, big: 1, problem: 2, improve: 2, important: 1, easy: 1, fast: 1, different: 1, hard: 1, actually: 1, really: 1, very: 1 } as Record<string, number>;

const FILLERS = ["um", "umm", "uh", "uhh", "eh", "er", "erm", "ah", "hmm", "mm", "mmm", "hm", "aa", "you know", "i mean", "sort of", "kind of", "like like", "okay so", "so yeah", "and all", "what do you say"];
/** The same words can be normal English ("someone you know", "what kind of", "and all the parts"). */
const NOT_FILLER: Record<string, { before?: RegExp; after?: RegExp }> = {
  "you know": { before: /^(do|did|if|as|when|before|someone|anyone|anybody|somebody|people|person|clients|business|businesses|what|who|how|that|let|will|already|everything|everyone|thing|things|words|once|until|so|sure|clinic|owner|provider|friend)$/, after: /^(someone|anyone|anybody|somebody|what|how|who|where|why|when|which|if|whether|that|the|your|exactly|it|about|a|an|any|your)$/ },
  "and all": { after: /^(?!(so|and|um|uh|like|then|but|i|it|basically|actually)$).+/ },
  "kind of": { before: /^(what|this|that|a|any|some|one|which|same|every|other|another|the|each|right|best|new)$/ },
  "sort of": { before: /^(what|this|that|a|any|some|one|which|same|every|other|another|the|each|right|best|new)$/ },
  ah: { after: /^(yes|okay|right|i|that|got|now|so|good|great|perfect)$/ },
  "i mean": { before: /^(what|that)$/, after: /^(it|that)$/ },
};
const SOUNDS = new Set(FILLERS.filter((f) => !f.includes(" ")));
const HEDGES = ["i think maybe", "i guess", "maybe we can", "hopefully", "i am not sure but", "just wanted to", "a little bit", "i will try", "somehow"];
const SIGNPOSTS = ["first", "second", "third", "firstly", "next", "then", "after that", "finally", "the problem", "the result", "for example", "because", "so that", "which means", "in short", "to sum up", "as a result", "that is why", "the next step", "before", "today"];

export interface Counted { word: string; count: number }
/** The little words that hold English together. Real speech is almost half made of them; random words are not. */
const GLUE = new Set("a an the i you he she it we they me him her us them my your his its our their this that these those is am are was were be been being do does did have has had will would can could should may might must not no and or but so because if when while as than then of to in on at for with from by about into over after before between out up down off one all some any each every more most very just also there here what which who how why where".split(" "));

/** Extra ways to hear a point: learners say "one clinic got 31 more bookings", not "the result was". */
const NUMBER = /\b(\d[\d,.]*|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|half|double|doubled|twice|tripled)\b/;
const ALSO: [RegExp, RegExp][] = [
  [/result|outcome|what changed|gain|number|proof|benefit/i, new RegExp(`${NUMBER.source}(?: \\w+){0,2} (?:more|extra|fewer|less|hours?|minutes?|bookings?|calls?|leads?|sales|clients|customers|percent|dollars|enquiries|appointments|orders|visits)|(?:saved?|gained|got|brought|cut|grew|won|increased|reduced|went up|went down|doubled)(?: \\w+){0,4} ${NUMBER.source}`)],
  [/example|story|client|case/i, /\b(one|a|our|this|last) (?:\w+ )?(client|clinic|customer|business|owner|shop|cafe|gym|team|provider|company|restaurant|builder|agency)\b|\bfor example\b/],
  [/problem|pain|struggle/i, /\b(miss(?:ed|ing|es)?|los(?:e|ing|es)|wast(?:e|ed|ing)|struggl\w+|problem|too (?:many|much|long|slow)|not enough|nobody|no one)\b/],
  [/next step|date|close|action/i, /\b(next step|can we|shall we|could we|let us|when can)\b|\b(call|meet|start|send|book|talk|test)\b(?: \w+){0,5} (tomorrow|next week|monday|tuesday|wednesday|thursday|friday)\b/],
  [/\bask\b|question|invite/i, /\b(can we|shall we|could we|could you|would you|do you|what about you|how about|what do|when can|tell me)\b/],
  [/who you help|audience|who it is for|who you are for/i, /\b(we|i) (?:help|work with|build for|build \w+ for|make \w+ for)\b|\bfor (?:small|local|busy)\b/],
];
const heardPoint = (k: KeyPoint, toks: string[], flat: string) => k.cues.some((c) => mentions(toks, c)) || ALSO.some(([label, said]) => label.test(k.label) && said.test(flat));
/** Without the AI coach nobody has checked every sentence, so the app never claims "client-ready" by itself. */
export const QUICK_CHECK = { grammar: 78, overall: 84 };

export interface TalkInput { text: string; seconds: number; keyPoints?: KeyPoint[]; targets?: string[]; /** Silent gaps over a second, when we recorded audio. */ pauses?: number; /** Typed instead of spoken: skip pace and fillers. */ typed?: boolean }
export interface TalkScores { clarity: number; words: number; grammar: number; fluency: number; structure: number }
export interface TalkReport {
  words: number; seconds: number; wpm: number;
  fillers: Counted[]; fillersPerMin: number;
  tired: (Counted & { upgrades: string[] })[];
  hedges: Counted[];
  repeats: string[];
  corrections: Correction[];
  covered: { label: string; hit: boolean }[];
  targets: { word: string; hit: boolean }[];
  signposts: number;
  pauses?: number;
  scores: TalkScores;
  overall: number;
  /** One thing to fix first, in plain words. */
  focus: { title: string; detail: string; tag: string };
}

/** Count phrases on word boundaries, longest first, without double counting. */
export function countPhrases(toks: string[], phrases: string[]): Counted[] {
  const used = new Array(toks.length).fill(false);
  const out: Counted[] = [];
  for (const phrase of [...phrases].sort((a, b) => b.split(" ").length - a.split(" ").length)) {
    const p = phrase.split(" ");
    let count = 0;
    for (let i = 0; i + p.length <= toks.length; i++) {
      const ok = NOT_FILLER[phrase];
      if (ok && (ok.before?.test(toks[i - 1] ?? "") || ok.after?.test(toks[i + p.length] ?? ""))) continue;
      if (p.every((w, k) => toks[i + k] === w && !used[i + k])) { p.forEach((_, k) => (used[i + k] = true)); count++; }
    }
    if (count) out.push({ word: phrase, count });
  }
  return out.sort((a, b) => b.count - a.count);
}

export const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);
const clamp = (n: number) => Math.round(Math.min(100, Math.max(0, n)));

export function analyseTalk(input: TalkInput): TalkReport {
  const toks = tokens(input.text);
  const words = toks.length;
  const seconds = Math.max(1, input.seconds);
  const minutes = seconds / 60;
  const wpm = input.typed ? 0 : Math.round(words / minutes);
  const fillers = input.typed ? [] : countPhrases(toks, FILLERS);
  const fillerTotal = fillers.reduce((s, f) => s + f.count, 0);
  const fillersPerMin = Math.round((fillerTotal / minutes) * 10) / 10;
  const tired = countPhrases(toks, Object.keys(TIRED)).filter((t) => t.count > (ALLOW[t.word] ?? 0)).map((t) => ({ ...t, upgrades: TIRED[t.word]! }));
  const hedges = countPhrases(toks, HEDGES);
  const repeats: string[] = [];
  for (let i = 1; i < toks.length; i++) if (toks[i] === toks[i - 1] && !["that", "had", "very", "really", "one", "two", "zero"].includes(toks[i]!)) repeats.push(toks[i]!);
  // "a um" is a filler, not an article mistake.
  const corrections = checkGrammar(input.text).filter((c) => !tokens(c.wrong).some((t) => SOUNDS.has(t)));
  const flat = toks.join(" ");
  const covered = (input.keyPoints ?? []).map((k) => ({ label: k.label, hit: heardPoint(k, toks, flat) }));
  /** Under a third of little words means the text is not real sentences. */
  const glue = words ? toks.filter((t) => GLUE.has(t)).length / words : 0, broken = words >= 12 && glue < 0.27;
  const targets = (input.targets ?? []).map((word) => ({ word, hit: mentions(toks, word) }));
  const signposts = countPhrases(toks, SIGNPOSTS).length;

  const enough = Math.min(1, words / 25);
  const per100 = (n: number) => (words ? (n / words) * 100 : 0);
  const coverage = covered.length ? covered.filter((c) => c.hit).length / covered.length : null;
  const targetRate = targets.length ? targets.filter((t) => t.hit).length / targets.length : null;
  const content = toks.filter((t) => t.length > 3);
  const variety = content.length ? new Set(content).size / content.length : 0;

  let fluency: number;
  if (input.typed) fluency = 75;
  else {
    const pace = wpm < 100 ? (100 - wpm) * 0.9 : wpm > 165 ? (wpm - 165) * 0.9 : 0;
    fluency = 100 - pace - fillersPerMin * 6 - per100(repeats.length) * 6 - (input.pauses ?? 0) * 2.5 / Math.max(1, minutes);
  }
  const tiredExtra = tired.reduce((s, t) => s + t.count, 0);
  const scores: TalkScores = {
    grammar: clamp(Math.min(QUICK_CHECK.grammar, 90 - per100(corrections.length) * 4.2) * (broken ? 0.45 : 1) * enough),
    words: clamp((58 + variety * 45 - per100(tiredExtra) * 5 + (targetRate === null ? 0 : (targetRate - 0.5) * 40)) * (broken ? 0.5 : 1) * enough),
    fluency: clamp(fluency * enough),
    structure: clamp((coverage === null ? 45 + signposts * 12 : coverage * 82 + Math.min(18, signposts * 5)) * (broken ? 0.5 : 1) * enough),
    clarity: clamp((100 - Math.min(50, per100(hedges.reduce((s, h) => s + h.count, 0)) * 9) - per100(fillerTotal) * 4 - per100(corrections.length) * 4 - (coverage === null ? 0 : (1 - coverage) * 25)) * (broken ? 0.35 : 1) * enough),
  };
  const shown = input.typed ? [scores.clarity, scores.words, scores.grammar, scores.structure] : Object.values(scores);
  // Many slips, or none of the points, cannot be saved by a good pace.
  const limit = coverage === 0 ? 50 : Math.min(QUICK_CHECK.overall, scores.grammar + 20);
  const overall = Math.round(Math.min(limit, shown.reduce((a, b) => a + b, 0) / shown.length));
  return { words, seconds: Math.round(seconds), wpm, fillers, fillersPerMin, tired, hedges, repeats, corrections, covered, targets, signposts, pauses: input.pauses, scores, overall, focus: focusOf() };

  function focusOf(): TalkReport["focus"] {
    if (broken) return { title: "Use full sentences", detail: "I heard words, but not sentences I can follow. Say who, what they did, and what changed.", tag: "talk:structure" };
    if (words < 25) return { title: "Say a little more", detail: "Speak for longer next time so there is enough to coach. Three short sentences are a good start.", tag: "talk:length" };
    const missing = covered.filter((c) => !c.hit), unsure = hedges.reduce((n, h) => n + h.count, 0);
    const options: [number, TalkReport["focus"]][] = [
      [100 - scores.grammar + (corrections[0] ? 8 : -100), { title: `Fix "${corrections[0]?.wrong}"`, detail: corrections[0] ? `Say "${corrections[0].right}". ${corrections[0].why}` : "", tag: corrections[0]?.tag ?? "g-articles" }],
      [100 - scores.fluency + (fillerTotal > 1 ? 5 : -100), { title: `Swap "${fillers[0]?.word}" for silence`, detail: `You used ${fillerTotal} filler sounds. Close your mouth, breathe, then start the next sentence.`, tag: "talk:fillers" }],
      [100 - scores.fluency + (wpm > 170 ? 0 : -100), { title: "Slow down", detail: `You spoke at ${wpm} words a minute. Clients follow 120 to 150 more easily. Pause after each number.`, tag: "talk:pace" }],
      [100 - scores.fluency + (wpm && wpm < 95 ? 0 : -100), { title: "Keep the sentence moving", detail: `You spoke at ${wpm} words a minute. Shorter sentences make it easier to reach 120.`, tag: "talk:pace" }],
      [100 - scores.structure + (missing.length >= 2 || (coverage ?? 1) < 0.5 ? 0 : -100), { title: `Add: ${missing[0]?.label}`, detail: "I did not hear this point. Give it one clear sentence of its own.", tag: "talk:structure" }],
      [100 - scores.clarity + (unsure >= 2 ? 6 : -100), { title: `Say it without "${hedges[0]?.word}"`, detail: `You used ${unsure} unsure phrases. Say what you will do, then stop.`, tag: "talk:unsure" }],
      [100 - scores.words + ((tired[0]?.count ?? 0) >= 2 ? 0 : -100), { title: `Replace "${tired[0]?.word}"`, detail: tired[0] ? `You used it ${times(tired[0].count)}. Try: ${tired[0].upgrades.join(", ")}.` : "", tag: `tired:${tired[0]?.word}` }],
    ];
    const best = options.sort((a, b) => b[0] - a[0])[0]!;
    if (best[0] > 15) return best[1];
    if (overall >= 72 && Math.min(...shown) >= 60) return { title: "Clear and easy to follow", detail: "Say it once more, a little shorter. Good speakers cut one sentence every time.", tag: "talk:polish" };
    const weakest = (Object.entries(scores) as [keyof TalkScores, number][]).filter(([k]) => !(input.typed && k === "fluency")).sort((a, b) => a[1] - b[1])[0]![0];
    return { title: `Work on ${{ clarity: "clarity", words: "stronger words", grammar: "grammar", fluency: "a steady pace", structure: "clear steps" }[weakest]}`, detail: { clarity: "Say your main point in the first sentence.", words: "Use one exact word instead of two general ones.", grammar: "Use shorter sentences. They leave less room for slips.", fluency: "Pause between sentences, not inside them.", structure: "Use three steps: the problem, what you did, the result." }[weakest], tag: "talk:structure" };
  }
}
