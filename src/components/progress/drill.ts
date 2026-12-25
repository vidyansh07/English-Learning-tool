/** Turns the learner's own mistakes into new gap questions with AI, and refuses anything the AI got wrong. */
import type { TaskAnswer } from "@/lib/ai-types";
import type { Skill } from "@/content/schema";
import type { Exercise, Mistake } from "@/engine/types";
import type { State } from "@/store/state";

export interface DrillTopic { tag: string; label: string; skill: Skill; mistakes: Mistake[] }
/** One point at a time: the one with the most mistakes, newest first when it is a tie. */
export function drillTopic(s: Pick<State, "mistakes" | "tagNames" | "attempts">): DrillTopic | null {
  const by = new Map<string, Mistake[]>();
  for (const m of [...s.mistakes].reverse()) (by.get(m.tag) ?? by.set(m.tag, []).get(m.tag)!).push(m);
  const [tag, list] = [...by].sort((a, b) => b[1].length - a[1].length)[0] ?? [];
  if (!tag || !list) return null;
  const skill = s.attempts.findLast((a) => a.tag === tag && a.kind !== "talk")?.skill ?? (tag.startsWith("g-articles") ? "articles" : tag.startsWith("g-") ? "grammar" : tag.startsWith("jargon:") ? "simplify" : "words");
  return { tag, label: s.tagNames[tag] ?? topicName(tag), skill, mistakes: list.slice(0, 8) };
}
const GROUP: [start: string, name: string][] = [["g-articles", "a, an and the"], ["g-prepositions", "prepositions"], ["g-tenses", "tenses"], ["g-agreement", "he does, they do"], ["g-word-order", "word order"], ["g-questions", "questions"], ["g-verb-patterns", "verb patterns"], ["g-nouns", "nouns you cannot count"], ["g-indian-english", "phrases that travel"], ["g-connecting", "linking words"], ["jargon:", "tech words in plain English"], ["trend", "tired internet words"], ["num", "numbers"], ["aussie", "Aussie phrases"]];
/** Talk corrections carry a tag that may never have been practised, so it has no saved name yet. */
export const topicName = (tag: string) => (tag.startsWith("tired:") ? `better words than "${tag.slice(6)}"` : (GROUP.find(([start]) => tag.startsWith(start))?.[1] ?? "this point"));

const clean = (x: string) => x.trim().toLowerCase();
type Item = TaskAnswer<"drill">["items"][number];
/** A usable question has one gap, two to four different options, and exactly one of them is the answer. */
export function goodItem(i: Item): boolean {
  const options = i.options.map(clean);
  return !/_{2,}|\[|\]/.test(i.before + i.after) && Boolean((i.before + i.after).trim()) && options.length >= 2 && options.length <= 4 && options.every(Boolean) && new Set(options).size === options.length && options.filter((o) => o === clean(i.answer)).length === 1;
}
/** Some models put the gap in the text as "____". One such gap can be repaired; two cannot. */
export function repair(i: Item): Item {
  const text = `${i.before}\u0000${i.after}`, gaps = text.match(/_{2,}/g) ?? [];
  if (gaps.length !== 1 || (i.before.trim() && i.after.trim() && !/_{2,}\s*$/.test(i.before) && !/^\s*_{2,}/.test(i.after))) return i;
  const [before = "", after = ""] = text.replace("\u0000", "").split(/_{2,}/);
  return { ...i, before, after };
}
export function toExercises(items: Item[], t: DrillTopic, stamp: number): Exercise[] {
  return items.map(repair).filter(goodItem).map((i, n) => {
    const before = /\S$/.test(i.before) ? `${i.before} ` : i.before, after = /^[\p{L}\p{N}]/u.test(i.after) ? ` ${i.after}` : i.after;
    return { kind: "gap", id: `ai-${stamp}-${n}`, card: `ai:${stamp}:${n}`, skill: t.skill, tag: t.tag, tagLabel: t.label, level: 3, prompt: "Choose the word that fits", before, after, options: i.options.map((o) => o.trim()), answer: i.options.find((o) => clean(o) === clean(i.answer))!.trim(), why: i.why };
  });
}
