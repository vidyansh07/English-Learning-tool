/** Everything the accent lab knows about a sound that is not in the content pack: short names, order, tone. */
import type { SoundLesson } from "@/content/schema";
import type { TagStat } from "@/engine/stuck";
import type { Colour } from "@/components/ui";
import { same, tokens } from "@/engine/text";

export type Group = SoundLesson["group"];
/** What list screens need, so they do not load whole lessons. */
export interface SoundCard { id: string; title: string; group: Group; level: number; short: string; words: string[] }

/** Letters as the learner knows them. Phonetic symbols come later, on the lesson itself. */
const SHORT: Record<string, string> = {
  "a-v-and-w": "v w", "a-th-in-think": "th", "a-th-in-this": "th", "a-t-and-d-forward": "t d", "a-puff-of-air": "p t k", "a-s-and-sh": "s sh", "a-z-not-j": "z j", "a-s-or-z-endings": "-s -z", "a-f-not-ph": "f p", "a-final-consonant-groups": "-sts", "a-starting-consonant-groups": "st-", "a-l-at-the-end": "-l", "a-australian-r": "r",
  "a-ship-or-sheep": "i ee", "a-bed-or-bad": "e a", "a-cat-or-cut": "a u", "a-pot-or-port": "o or", "a-full-or-fool": "u oo", "a-vowel-in-work": "er", "a-schwa": "uh", "a-vowel-in-day": "ay", "a-vowel-in-go": "oh", "a-vowel-in-price": "eye", "a-near-or-square": "ear air",
};
export function cardOf(s: SoundLesson): SoundCard {
  const short = SHORT[s.id] ?? s.words[0]!, pair = s.pairs[0];
  return { id: s.id, title: s.title, group: s.group, level: s.level, short, words: pair && short.includes(" ") ? [pair.a, pair.b] : s.words.slice(0, 3) };
}

export interface Section { id: string; title: string; line: string; groups: Group[]; colour: Colour }
export const SECTIONS: Section[] = [
  { id: "consonants", title: "Consonants", line: "Where the tongue and lips touch.", groups: ["consonant"], colour: "lagoon" },
  { id: "vowels", title: "Vowels", line: "How long, how open, how round.", groups: ["vowel"], colour: "jacaranda" },
  { id: "beat", title: "Beat and flow", line: "Which part is strong, and how words join.", groups: ["stress", "rhythm", "linking"], colour: "wattle" },
  { id: "tone", title: "Melody", line: "Where your voice goes up and down.", groups: ["intonation"], colour: "reef" },
  { id: "aussie", title: "Australian habits", line: "Train your ear first. Copy only what you like.", groups: ["aussie"], colour: "gum" },
];
export const sectionOf = (g: Group) => SECTIONS.find((s) => s.groups.includes(g))!;

/** Lessons of one section, in the order its groups are listed. */
export const inSection = <T extends { group: Group }>(x: Section, list: T[]): T[] => x.groups.flatMap((g) => list.filter((s) => s.group === g));

/** The order that helps Hindi speakers most: the mix-ups that change words, then length, then the beat. */
export const FIRST_FOR_HINDI = ["a-v-and-w", "a-th-in-think", "a-t-and-d-forward", "a-ship-or-sheep", "a-word-stress-basics", "a-th-in-this", "a-pot-or-port"];

export type Level = "new" | "started" | "weak" | "growing" | "clear";
export const LEVEL_TEXT: Record<Level, string> = { new: "Not started", started: "Just started", weak: "Needs work", growing: "Getting clearer", clear: "Clear" };
export function levelOf(t: TagStat | undefined): Level {
  if (!t) return "new";
  if (t.seen < 5) return "started";
  return t.accuracy < 0.6 ? "weak" : t.accuracy >= 0.85 && t.seen >= 8 ? "clear" : "growing";
}
/** 0–1 for the bar: right answers out of the ten that make a sound "clear". */
export const fillOf = (t: TagStat | undefined) => (t ? Math.min(1, t.right / 10) : 0);

/** The one sound to train now: something started and shaky first, then the next new one in our order. */
export function nextSound(cards: SoundCard[], stats: Map<string, TagStat>): SoundCard | undefined {
  const by = new Map(cards.map((c) => [c.id, c]));
  const shaky = cards.filter((c) => { const l = levelOf(stats.get(c.id)); return l === "weak" || (l === "growing" && stats.get(c.id)!.accuracy < 0.7); }).sort((a, b) => stats.get(a.id)!.accuracy - stats.get(b.id)!.accuracy)[0];
  if (shaky) return shaky;
  const order = [...FIRST_FOR_HINDI, ...cards.map((c) => c.id)].map((id) => by.get(id)).filter((c) => c !== undefined);
  return order.find((c) => levelOf(stats.get(c.id)) !== "clear") ?? cards[0];
}

/* ---------- Which word did the browser hear? ---------- */
/** Words that sound the same as a practice word in Australian English. The browser may write either. */
const TWINS = "veil vale vail|whale wail|vain vein vane|wine whine|while wile|vile vial|way weigh|ways weighs|tie thai|pie pi|buy by bye|write right rite|sent cent scent|heard herd|cart kart|peak peek pique|cheap cheep|feet feat|steal steel|been bean|team teem|through threw|fourth forth|fort fought|taught taut|rice rhys|prize prise|raise rays|sees seas seize|pair pear|fair fare|bear bare|there their|dear deer|pier peer|hair hare|air heir|stair stare|here hear|mail male|sale sail|main mane|pain pane|wait weight|gate gait|might mite|floor flaw|shore sure|so sew sow|saw sore soar|law lore|court caught|cord chord|nought naught|bowl bole|ball bawl|not knot|pour poor paw pore|core corps|cause cores|course coarse|heart hart|torn tawn|word whirred|guest guessed|find fined|build billed|road rode rowed|light lite|one won|sell cell|sea see|least leased|bread bred|know no|led lead|two too to|sort sought".split("|").map((g) => g.split(" "));
const twinOf = new Map<string, Set<string>>();
for (const g of TWINS) for (const w of g) twinOf.set(w, new Set([...(twinOf.get(w) ?? []), ...g]));
export const soundsLike = (a: string, b: string) => same(a, b) || Boolean(twinOf.get(a)?.has(b));

/** Which of the two words is in what the browser wrote. "both" when it wrote both, null when neither. */
export function heardWhich(heard: string, a: string, b: string): "a" | "b" | "both" | null {
  const toks = [...tokens(heard), ...heard.toLowerCase().split(/\s+/)];
  const has = (w: string) => { const want = tokens(w); return want.length > 0 && want.every((x) => toks.some((t) => soundsLike(x, t))) || toks.some((t) => soundsLike(w.toLowerCase(), t)); };
  const inA = has(a), inB = has(b);
  return inA && inB ? "both" : inA ? "a" : inB ? "b" : null;
}

/** One clear pattern, drawn as dots: which beats a word has and which is strong. */
export const beatKey = (count: number, strong: number) => Array.from({ length: count }, (_, i) => (i === strong ? "O" : "o")).join("");
/** Like `tone` in ui, but callable from server components. */
export const tint = (c: Colour) => ({ "--tint": `var(--${c}-tint)`, "--deep": `var(--${c}-deep)`, "--fill": `var(--${c})`, "--on": `var(--${c}-on)` }) as import("react").CSSProperties;
