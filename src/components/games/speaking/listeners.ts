/** The three listeners, what each one needs, and how we compare what the learner said to them. */
import type { AnimalName } from "@/components/art/Animal";
import type { JargonEntry, KeyPoint } from "@/content/schema";
import { fillSlots, type StoryProfile } from "@/content/slots";
import type { TalkReport } from "@/engine/speech";
import { tokens } from "@/engine/text";
import { COMPARE, findJargon, hasComparison, keywords, sentenceStats, shortTerm } from "./tools";

export type ListenerId = "child" | "client" | "engineer";
export interface ListenerInfo { id: ListenerId; name: string; who: string; animal: AnimalName; tip: string; /** For the AI listener. */ brief: string; point: KeyPoint }
export const LISTENERS: ListenerInfo[] = [
  { id: "child", name: "Ruby", who: "ten years old", animal: "quokka", tip: "One picture from daily life. No tech words at all.", brief: "a curious ten-year-old child in Australia", point: COMPARE },
  { id: "client", name: "Priya", who: "a clinic owner", animal: "koala", tip: "Say what changes for her: time, money or fewer headaches.", brief: "a busy clinic owner in Australia with no technical background", point: { label: "What changes for the client", cues: ["so you", "so your", "you can", "your team", "your business", "your clients", "your customers", "save", "means", "fewer", "instead of", "more time"] } },
  { id: "engineer", name: "Dev", who: "an engineer", animal: "dingo", tip: "Name the parts, and say where it can fail.", brief: "a senior software engineer who wants precise, honest details", point: { label: "How it works, and its limits", cues: ["first", "then", "when", "sends", "stores", "calls", "checks", "depends", "limit", "fails", "unless", "only works", "however", "trade-off"] } },
];

export interface Idea { id: string; label: string; asks: Record<ListenerId, string>; points: KeyPoint[]; level: number; entry?: JargonEntry }
export function termIdea(e: JargonEntry): Idea {
  const t = shortTerm(e.term);
  return { id: e.id, label: t, level: e.level, entry: e, points: [{ label: "The main idea", cues: keywords(`${e.plain} ${e.analogy} ${e.clientLine}`, [e.term]).slice(0, 30) }], asks: { child: `I heard you say "${t}". What does that mean?`, client: `Somebody said "${t}" in a meeting, and I just nodded. What does it mean for my business?`, engineer: `So, "${t}". How does it work, and where does it go wrong?` } };
}
/** The learner's own ideas, from My Story. */
export function storyIdeas(p: StoryProfile): Idea[] {
  return [
    { id: "my-project", label: "Your best project", level: 3, points: [], asks: { child: "What did you make at work? Is it like a game?", client: "What did you build, and what would it do for my clinic?", engineer: fillSlots("Tell me about {project}. What happens behind the screen?", p) } },
    { id: "my-business", label: "What your business does", level: 2, points: [], asks: { child: "What do you do all day?", client: "What do you do, and why would I need it?", engineer: fillSlots("What does {business} build, and how do you build it?", p) } },
    { id: "my-vision", label: "Your vision", level: 3, points: [], asks: { child: "What do you want to make when you are older?", client: "Where will your company be in five years, and why should I care?", engineer: "What are you building in the next five years, and what is the hard part?" } },
  ];
}

export interface Told { id: ListenerId; text: string; report: TalkReport; perSentence: number; estimated: boolean; jargon: string[]; tired: string[]; comparison: boolean }
export function measure(id: ListenerId, text: string, report: TalkReport, pack: JargonEntry[]): Told {
  return { id, text, report, ...sentenceStats(text), jargon: findJargon(text, pack), tired: report.tired.map((t) => t.word), comparison: hasComparison(text) };
}
/** Share of meaning words that two answers have in common. */
export function overlap(a: string, b: string): number {
  const x = new Set(keywords(a)), y = new Set(keywords(b));
  if (!x.size || !y.size) return 0;
  return [...x].filter((w) => y.has(w)).length / Math.min(x.size, y.size);
}

export interface Change { ok: boolean; text: string; /** Two listeners heard the same words. */ copied?: boolean }
/** What changed between the listeners, in plain words. */
export function changes(told: Told[], idea?: string): Change[] {
  const by = Object.fromEntries(told.map((t) => [t.id, t])) as Partial<Record<ListenerId, Told>>, { child, client, engineer } = by;
  const out: Change[] = [];
  const other = (t: Told) => t.jargon.filter((j) => j.toLowerCase() !== idea?.toLowerCase());
  if (child) {
    const tech = other(child);
    out.push(tech.length ? { ok: false, text: `Ruby heard ${list(tech)}. Swap ${tech.length === 1 ? "it" : "each one"} for something she can see or touch.` } : { ok: true, text: "You kept tech words away from Ruby." });
    if (!child.comparison) out.push({ ok: false, text: "Ruby got no comparison. Add \"It's like…\" with something from school or home." });
    else out.push({ ok: true, text: "You gave Ruby a picture to hold on to." });
  }
  if (client) {
    const you = tokens(client.text).filter((w) => w === "you" || w === "your").length;
    out.push(you >= 2 ? { ok: true, text: "You talked to Priya about her own business." } : { ok: false, text: "Priya heard about the technology, not about herself. Use \"you\" and \"your clinic\"." });
  }
  if (engineer) out.push(engineer.jargon.length ? { ok: true, text: `Dev got exact words: ${list(engineer.jargon.slice(0, 3))}.` } : { ok: false, text: "Dev is ready for the real terms. With him, exact words save time." });
  if (child && engineer) {
    const same = overlap(child.text, engineer.text);
    if (same > 0.6) out.push({ ok: false, copied: true, text: `Ruby and Dev heard almost the same words (${Math.round(same * 100)}% shared). Change the picture, not only the tone.` });
    else if (child.perSentence < engineer.perSentence) out.push({ ok: true, text: "Your sentences were shorter for Ruby than for Dev." });
  }
  return out;
}
const list = (xs: string[]) => (xs.length < 2 ? `"${xs[0]}"` : `${xs.slice(0, -1).map((x) => `"${x}"`).join(", ")} and "${xs.at(-1)}"`);
