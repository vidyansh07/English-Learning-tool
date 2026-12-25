import type { PackItem, Stage } from "@/content/schema";
import { sample } from "@/engine/random";
import { plain } from "@/engine/text";
import type { State } from "@/store/state";
import { upgraded } from "../feed/feed-data";

export interface Line { id: string; text: string; hindi?: string; /** A short line under the phrase. */ note?: string }
export interface ListenSet { id: string; title: string; about: string; lines: Line[]; /** What to do when the set is still empty. */ empty?: string }
export const LISTEN_PACKS = ["phrases", "aussie", "sounds", "hooks", "words", "trends", "upgrades"] as const;
export type ListenLib = { [K in (typeof LISTEN_PACKS)[number]]: PackItem<K>[] };

const unquote = (t: string) => t.replace(/"/g, "");
const STAGE_SETS: { id: string; title: string; about: string; stages: Stage[] }[] = [
  { id: "intro", title: "Introductions", about: "Who you are, in one breath", stages: ["intro"] },
  { id: "questions", title: "Questions to ask", about: "Get the client talking", stages: ["discovery"] },
  { id: "project", title: "Explain a project", about: "What you built and why it helps", stages: ["explain", "features"] },
  { id: "money", title: "Money talk", about: "Prices, savings and revenue", stages: ["money"] },
  { id: "doubt", title: "Handle doubt", about: "Calm answers to hard questions", stages: ["objection"] },
  { id: "closing", title: "Conclude and close", about: "Sum up and ask for the yes", stages: ["conclusion", "closing"] },
];

/** Things you saved with the heart, as lines you can say. */
function savedLines(s: State, lib: ListenLib): Line[] {
  const find = new Map<string, Line>([
    ...lib.phrases.map((p) => [p.id, phraseLine(p)] as const),
    ...lib.aussie.map((a) => [a.id, { id: a.id, text: unquote(a.example), note: `${a.phrase}: ${a.meaning}` }] as const),
    ...lib.hooks.map((h) => [h.id, { id: h.id, text: h.strong }] as const),
    ...lib.words.map((w) => [w.id, { id: w.id, text: plain(w.examples[0]!.text), hindi: w.hindi, note: `${w.word}: ${w.meaning}` }] as const),
    ...lib.trends.map((t) => [t.id, { id: t.id, text: t.fresherExample, note: `About "${t.word}"` }] as const),
    ...lib.upgrades.map((u) => [u.id, { id: u.id, text: upgraded(u).join(u.strong), note: `${u.strong}, not ${u.weak}` }] as const),
  ]);
  return Object.entries(s.saved).filter(([, at]) => at > 0).sort((a, b) => b[1] - a[1]).flatMap(([id]) => find.get(id) ?? []);
}
/** The right version of recent mistakes. Word choices such as "good → strong" are not sentences, so they stay out. */
function mistakeLines(s: State): Line[] {
  const seen = new Set<string>();
  return [...s.mistakes].reverse().filter((m) => !m.right.includes("→") && /\s/.test(m.right.trim()) && !seen.has(m.right) && seen.add(m.right)).slice(0, 40).map((m) => ({ id: m.id, text: m.right, note: m.why }));
}
const phraseLine = (p: PackItem<"phrases">): Line => ({ id: p.id, text: p.text, hindi: p.hindi });

export function listenSets(lib: ListenLib, s: State): ListenSet[] {
  return [
    ...STAGE_SETS.map((x) => ({ id: x.id, title: x.title, about: x.about, lines: lib.phrases.filter((p) => x.stages.includes(p.stage)).map(phraseLine) })),
    { id: "saved", title: "My saved lines", about: "Everything you gave a heart", lines: savedLines(s, lib), empty: "Tap the heart on a phrase and it plays here." },
    { id: "mistakes", title: "My mistakes, said right", about: "The correct version of your slips", lines: mistakeLines(s), empty: "Nothing here yet. Wrong answers come here as right sentences." },
    { id: "aussie", title: "Australian phrases", about: "Safe to say to a client", lines: lib.aussie.filter((a) => a.use === "client-safe").map((a) => ({ id: a.id, text: unquote(a.example), note: `${a.phrase}: ${a.meaning}` })) },
    { id: "accent", title: "Clear sounds", about: "Lines that train one sound at a time", lines: lib.sounds.flatMap((x) => x.sentences.slice(0, 2).map((t, i) => ({ id: `${x.id}:${i}`, text: t, note: x.title }))) },
  ];
}

export type Length = "10" | "20" | "loop";
/** The lines for one run: your own sets keep their order, the others are mixed so each run is new. */
export function pickLines(set: ListenSet, length: Length): Line[] {
  const own = set.id === "saved" || set.id === "mistakes", n = length === "loop" ? set.lines.length : Number(length);
  return own ? set.lines.slice(0, n) : sample(set.lines, n);
}
