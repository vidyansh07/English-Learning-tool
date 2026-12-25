/** One shape for everything a learner can look up or save, whatever pack it comes from. */
import type { Library } from "@/content/load";
import type { PackName } from "@/content/schema";
import { fillSlots, type StoryProfile } from "@/content/slots";
import { STAGE_LABEL } from "@/engine/makers";
import { capital } from "@/engine/text";

export type Kind = "word" | "very" | "pair" | "rule" | "blueprint" | "jargon" | "phrase" | "story" | "aussie" | "trend" | "hook" | "sound" | "stress";
export interface Entry {
  id: string;
  kind: Kind;
  href: string;
  title: string;
  sub: string;
  hindi?: string;
  /** Tired words that this one replaces. */
  insteadOf?: string[];
  /** Other names people may type: synonyms, the tired word it replaces, the short form of a term. */
  keys: string[];
  /** Everything else worth finding, lower weight. */
  body: string;
}
/** Name for one item, name for the group, and the pack it lives in. Order = order of the filter chips. */
export const KINDS: Record<Kind, { one: string; many: string; pack: PackName; prefix: string }> = {
  word: { one: "Word", many: "Words", pack: "words", prefix: "w" },
  very: { one: "Instead of very", many: "Instead of very", pack: "upgrades", prefix: "up" },
  pair: { one: "Easily confused", many: "Easily confused", pack: "pairs", prefix: "cp" },
  rule: { one: "Grammar rule", many: "Grammar", pack: "grammar", prefix: "g" },
  blueprint: { one: "Blueprint", many: "Blueprints", pack: "blueprints", prefix: "b" },
  jargon: { one: "Jargon", many: "Jargon", pack: "jargon", prefix: "j" },
  phrase: { one: "Phrase", many: "Phrases", pack: "phrases", prefix: "ph" },
  story: { one: "Story", many: "Stories", pack: "stories", prefix: "s" },
  aussie: { one: "Australian phrase", many: "Australian phrases", pack: "aussie", prefix: "au" },
  trend: { one: "Internet word", many: "Internet words", pack: "trends", prefix: "t" },
  hook: { one: "Hook", many: "Hooks", pack: "hooks", prefix: "h" },
  sound: { one: "Sound lesson", many: "Sound lessons", pack: "sounds", prefix: "a" },
  stress: { one: "Word stress", many: "Word stress", pack: "stress", prefix: "st" },
};
export const KIND_LIST = Object.keys(KINDS) as Kind[];
const BY_PREFIX = new Map(KIND_LIST.map((k) => [KINDS[k].prefix, k]));
/** "cp-revenue-profit" belongs to the pairs pack. */
export const kindOf = (id: string): Kind | undefined => BY_PREFIX.get(id.split("-")[0]!);

export function entriesOf(kind: Kind, lib: Library, profile: StoryProfile = {}): Entry[] {
  const e = (x: Omit<Entry, "kind">): Entry => ({ kind, ...x });
  switch (kind) {
    case "word": return (lib.words ?? []).map((w) => e({ id: w.id, href: `/words/${w.id}`, title: w.word, sub: capital(w.meaning), hindi: w.hindi, insteadOf: w.replaces, keys: [...w.replaces, ...w.synonyms.map((s) => s.word)], body: [...w.collocations, ...w.antonyms].join(" ") }));
    case "very": return (lib.upgrades ?? []).map((u) => e({ id: u.id, href: `/words/very#${u.id}`, title: u.strong, sub: `One strong word instead of "${u.weak}"`, keys: [u.weak, u.weak.replace(/^very /, ""), ...u.alternatives], body: u.sentence }));
    case "pair": return (lib.pairs ?? []).map((p) => e({ id: p.id, href: `/words/pairs#${p.id}`, title: `${capital(p.a)} or ${p.b}`, sub: p.difference, keys: [p.a, p.b], body: "" }));
    case "rule": return (lib.grammar ?? []).map((g) => e({ id: g.id, href: `/grammar/${g.id}`, title: g.title, sub: g.rule, keys: [g.group.replace("-", " ")], body: [g.memoryTrick, ...g.wrongRight.flatMap((x) => [x.wrong, x.right])].join(" ") }));
    case "blueprint": return (lib.blueprints ?? []).map((b) => e({ id: b.id, href: `/blueprints/${b.id}`, title: b.title, sub: b.goal, keys: [b.stage, STAGE_LABEL[b.stage]], body: `${b.when} ${b.powerWords.join(" ")}` }));
    case "jargon": return (lib.jargon ?? []).map((j) => e({ id: j.id, href: `/jargon/${j.id}`, title: j.term, sub: j.plain, hindi: j.hindi, keys: termNames(j.term), body: j.clientLine }));
    case "phrase": return (lib.phrases ?? []).map((p) => e({ id: p.id, href: `/phrases/${p.stage}#${p.id}`, title: fillSlots(p.text, profile), sub: p.tip, hindi: p.hindi, keys: [p.stage, STAGE_LABEL[p.stage]], body: p.insteadOf }));
    case "story": return (lib.stories ?? []).map((s) => e({ id: s.id, href: `/stories/${s.id}`, title: s.title, sub: s.takeaway, keys: [], body: s.vocab.map((v) => v.word).join(" ") }));
    case "aussie": return (lib.aussie ?? []).map((a) => e({ id: a.id, href: `/accent/aussie#${a.id}`, title: capital(a.phrase), sub: capital(a.meaning), keys: [], body: a.example }));
    case "trend": return (lib.trends ?? []).map((t) => e({ id: t.id, href: "/social#words", title: capital(t.word), sub: `Fresher: ${t.fresher.join(", ")}.`, keys: t.fresher, body: t.meaning }));
    case "hook": return (lib.hooks ?? []).map((h) => e({ id: h.id, href: "/social#hooks", title: h.strong, sub: `Pattern: ${h.pattern}`, keys: [], body: h.why }));
    case "sound": return (lib.sounds ?? []).map((s) => e({ id: s.id, href: `/accent/${s.id}`, title: s.title, sub: s.why, keys: s.symbol ? [s.symbol.replaceAll("/", "")] : [], body: s.words.join(" ") }));
    case "stress": return (lib.stress ?? []).map((w) => e({ id: w.id, href: `/accent/stress#${w.id}`, title: capital(w.word), sub: `The strong beat is "${w.syllables[w.stress]}": ${w.syllables.map((x, i) => (i === w.stress ? x.toUpperCase() : x)).join("-")}`, keys: [], body: "" }));
  }
}
/** "LLM (large language model)" can be found by either name. */
export function termNames(term: string): string[] {
  const m = term.match(/^(.+?)\s*\((.+)\)$/);
  return m ? [m[1]!, m[2]!] : [term];
}
