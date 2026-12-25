/** Builds the endless feed: every idea is one card, mixed by kind, seeded by day, with the learner's own topics first. */
import { STAGES, type AussiePhrase, type Hook, type Phrase, type Stage, type TrendWord, type Upgrade, type WordEntry } from "@/content/schema";
import type { CoachId } from "@/engine/coaches";
import { articleFor } from "@/engine/grammar-check";
import { STAGE_LABEL } from "@/engine/makers";
import { seeded, type Rng } from "@/engine/random";
import { capital, plain } from "@/engine/text";
import type { Exercise } from "@/engine/types";
import type { Colour } from "@/components/ui";

export type FeedItem =
  | { kind: "phrase"; item: Phrase }
  | { kind: "hook"; item: Hook }
  | { kind: "trend"; item: TrendWord }
  | { kind: "upgrade"; item: Upgrade }
  | { kind: "aussie"; item: AussiePhrase }
  | { kind: "word"; item: WordEntry }
  /** A phrase from a few cards ago, to say from memory. */
  | { kind: "recall"; item: Phrase };
export type FeedKind = Exclude<FeedItem["kind"], "recall">;
export type FeedCard = FeedItem & { key: string };
export interface FeedLib { phrases: Phrase[]; hooks: Hook[]; trends: TrendWord[]; upgrades: Upgrade[]; aussie: AussiePhrase[]; words: WordEntry[] }
export interface FeedTaste { stages: Set<Stage>; weak: string[]; seen: Set<string> }

export const KINDS: { value: FeedKind | "all"; label: string }[] = [
  { value: "all", label: "Everything" }, { value: "phrase", label: "Client phrases" }, { value: "word", label: "Better words" }, { value: "hook", label: "Hooks" },
  { value: "trend", label: "Internet words" }, { value: "upgrade", label: "Instead of \"very\"" }, { value: "aussie", label: "Australian" },
];
/** How often each kind comes up. */
const SHARE: Record<FeedKind, number> = { phrase: 6, word: 3, hook: 2, upgrade: 2, trend: 2, aussie: 2 };
const RECALL_EVERY = 8;

/** Stages of the things you saved: phrases by their stage, blueprints by the stage in their id. */
export function savedStages(saved: Record<string, number>, phrases: Phrase[]): Set<Stage> {
  const on = new Set(Object.keys(saved).filter((id) => saved[id]! > 0)), out = new Set<Stage>();
  for (const p of phrases) if (on.has(p.id)) out.add(p.stage);
  for (const id of on) { const s = STAGES.find((x) => id.startsWith(`b-${x}-`)); if (s) out.add(s); }
  return out;
}
const tagsOf = (c: FeedItem): string[] => (c.kind === "phrase" || c.kind === "recall" ? [`stage:${c.item.stage}`] : c.kind === "hook" ? ["stage:hook"] : c.kind === "trend" ? ["trend"] : c.kind === "upgrade" ? ["tired:very", `tired:${c.item.weak.split(" ").at(-1)}`] : c.kind === "aussie" ? ["aussie"] : c.item.replaces.map((r) => `tired:${r}`));

/** One full pass over the content. `pass` goes up when somebody reaches the end, and gives a new order. */
export function feedPass(lib: FeedLib, only: FeedKind | "all", taste: FeedTaste, day: string, pass: number): FeedCard[] {
  const rng: Rng = seeded(`feed:${day}:${only}:${pass}`);
  const all: Record<FeedKind, FeedItem[]> = {
    phrase: lib.phrases.map((item) => ({ kind: "phrase", item })), hook: lib.hooks.map((item) => ({ kind: "hook", item })), trend: lib.trends.map((item) => ({ kind: "trend", item })),
    upgrade: lib.upgrades.map((item) => ({ kind: "upgrade", item })), aussie: lib.aussie.map((item) => ({ kind: "aussie", item })), word: lib.words.map((item) => ({ kind: "word", item })),
  };
  const rank = (c: FeedItem) => rng() + (tagsOf(c).some((t) => taste.weak.includes(t)) ? 0.35 : 0) + ((c.kind === "phrase" && taste.stages.has(c.item.stage)) || (c.kind === "hook" && taste.stages.has("hook")) ? 0.3 : 0) - (taste.seen.has(c.item.id) ? 2 : 0);
  const kinds = (Object.keys(all) as FeedKind[]).filter((k) => (only === "all" || k === only) && all[k].length);
  const queue = Object.fromEntries(kinds.map((k) => [k, all[k].map((c) => [rank(c), c] as const).sort((a, b) => b[0] - a[0]).map((x) => x[1])])) as Record<FeedKind, FeedItem[]>;
  const credit = Object.fromEntries(kinds.map((k) => [k, rng() * 3])) as Record<FeedKind, number>;
  const out: FeedCard[] = [];
  let last: FeedKind | null = null, fresh: Phrase[] = [], since = 0;
  for (;;) {
    const open = kinds.filter((k) => queue[k].length);
    if (!open.length) return out;
    const from: FeedKind[] = open.length > 1 ? open.filter((k) => k !== last) : open;
    open.forEach((k) => (credit[k] += SHARE[k] * (0.6 + rng() * 0.8)));
    const kind = from.reduce((a, b) => (credit[b] > credit[a] ? b : a));
    credit[kind] -= open.reduce((t, k) => t + SHARE[k], 0);
    const c = queue[kind].shift()!;
    out.push({ ...c, key: `${pass}:${c.item.id}` });
    last = kind; since++;
    if (c.kind === "phrase") fresh.push(c.item);
    if (since >= RECALL_EVERY && fresh.length > 1) { const p = fresh[0]!; out.push({ kind: "recall", item: p, key: `${pass}:recall:${p.id}` }); fresh = []; since = 0; }
  }
}

/* ---------- What a card says ---------- */
const STAGE_COLOUR: Record<Stage, Colour> = { intro: "wattle", discovery: "reef", explain: "lagoon", features: "jacaranda", money: "gum", proof: "lagoon", objection: "bottlebrush", conclusion: "reef", closing: "gum", followup: "wattle", vision: "jacaranda", hook: "bottlebrush" };
export const colourOf = (c: FeedItem): Colour => (c.kind === "phrase" ? STAGE_COLOUR[c.item.stage] : ({ hook: "wattle", trend: "bottlebrush", upgrade: "jacaranda", aussie: "lagoon", word: "gum", recall: "reef" } as const)[c.kind]);
export const coachOf = (c: FeedItem): CoachId => (c.kind === "phrase" || c.kind === "recall" ? (c.item.stage === "money" ? "wombat" : c.item.stage === "hook" ? "roo" : "kooka") : c.kind === "hook" ? "roo" : c.kind === "aussie" ? "lyra" : c.kind === "trend" ? "quill" : "platy");
export const labelOf = (c: FeedItem): string => (c.kind === "phrase" ? `Phrase for ${STAGE_LABEL[c.item.stage]}` : { hook: "First line for a post", trend: "Internet word", upgrade: "One word instead of two", aussie: "Australian phrase", word: "A better word", recall: "Do you remember this one?" }[c.kind]);
/** The upgrade sentence with the strong word in place, and a / an corrected when the next word changes it. */
export function upgraded(u: Upgrade): [before: string, after: string] {
  const at = u.sentence.toLowerCase().indexOf(u.weak.toLowerCase());
  const before = u.sentence.slice(0, at).replace(/\b(a|an) $/i, (m) => (m[0] === "A" ? `${capital(articleFor(u.strong))} ` : `${articleFor(u.strong)} `));
  return [before, u.sentence.slice(at + u.weak.length)];
}
const strongAt = (u: Upgrade) => (upgraded(u)[0] ? u.strong : capital(u.strong));
/** What the voice reads and what "Say it" checks. */
export const sayOf = (c: FeedItem): string => (c.kind === "phrase" || c.kind === "recall" ? c.item.text : c.kind === "hook" ? c.item.strong : c.kind === "trend" ? c.item.fresherExample : c.kind === "upgrade" ? upgraded(c.item).join(strongAt(c.item)) : c.kind === "aussie" ? c.item.example.replace(/"/g, "") : plain(c.item.examples[0]!.text));
export function tipOf(c: FeedItem): string {
  switch (c.kind) {
    case "phrase": case "recall": return c.item.tip;
    case "hook": return c.item.why;
    case "trend": return c.item.meaning;
    case "upgrade": return `Also good: ${c.item.alternatives.join(", ")}.`;
    case "aussie": return { "client-safe": "Safe to say to a client.", "casual-only": "Keep this one for casual chats.", "understand-only": "Understand it when you hear it. Do not say it yourself." }[c.item.use];
    case "word": return c.item.watchOut ?? `${capital(c.item.synonyms[0]!.word)}: ${c.item.synonyms[0]!.nuance}.`;
  }
}
/** The same knowledge card the games use, so a "Say it" here also counts there. */
export function sayExercise(c: FeedItem): { ex: Exercise; noCard: boolean } {
  const known = c.kind === "phrase" || c.kind === "recall" || c.kind === "word", tag = tagsOf(c)[0]!;
  const tagLabel = c.kind === "phrase" || c.kind === "recall" ? STAGE_LABEL[c.item.stage] : { hook: STAGE_LABEL.hook, trend: "internet words", upgrade: "one strong word instead of \"very\"", aussie: "Australian phrases", word: `better words than "${c.kind === "word" ? c.item.replaces[0] : ""}"` }[c.kind];
  return { noCard: !known, ex: { id: `feed:${c.item.id}`, card: `${c.item.id}:say`, kind: "say", skill: "fluency", tag, tagLabel, level: "level" in c.item ? c.item.level : 2, prompt: "Say it", text: sayOf(c) } };
}
