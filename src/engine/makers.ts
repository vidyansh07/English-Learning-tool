/**
 * Turns content into exercises. A Maker is a cheap recipe: we can hold thousands of them,
 * choose by card, tag, skill, level or kind, and build only the few we show.
 */
import type { Library } from "@/content/load";
import type { Domain, Skill, Stage } from "@/content/schema";
import { fillSlots, type StoryProfile } from "@/content/slots";
import type { Exercise, ExerciseKind, Level, PassagePart } from "./types";
import { pick, sample, scramble, shuffle, type Rng } from "./random";
import { capital, plain } from "./text";
import { kindOfNumber, NUMBER_TYPES, numberExercise } from "./numbers";

export interface Maker {
  card: string;
  kind: ExerciseKind;
  skill: Skill;
  /** Main sticking point first, then wider groups, e.g. ["g-hour-an", "g-articles"]. */
  tags: string[];
  tagLabel: string;
  level: Level;
  stage?: Stage;
  domain?: Domain;
  source: string;
  make: (rng: Rng) => Exercise;
}

export const STAGE_LABEL: Record<Stage, string> = { intro: "introducing yourself", discovery: "asking and listening", explain: "explaining a project", features: "explaining features", money: "money talk", proof: "showing proof", objection: "handling doubt", conclusion: "concluding", closing: "closing", followup: "following up", vision: "vision and pitch", hook: "hooks for social media" };
const MONEY_WORDS = /revenue|profit|price|cost|margin|invoice|quote|economic|earn|budget|discount|refund|deposit/i;

const maskWord = (w: string) => w.split(" ").map((x) => x[0] + " ·".repeat(Math.max(0, x.length - 1))).join("   ");
const splitAt = (text: string, needle: string): [string, string] => { const i = text.toLowerCase().indexOf(needle.toLowerCase()); return [text.slice(0, i), text.slice(i + needle.length)]; };

export function makersFrom(lib: Library, profile: StoryProfile = {}): Maker[] {
  const out: Maker[] = [];
  const add = (m: Omit<Maker, "make">, make: (rng: Rng, base: Base) => Exercise) => {
    out.push({ ...m, make: (rng) => make(rng, { id: `${m.card}#${Math.floor(rng() * 1e9).toString(36)}`, card: m.card, skill: m.skill, tag: m.tags[0]!, tagLabel: m.tagLabel, level: m.level }) });
  };

  /* Words */
  const words = lib.words ?? [];
  const synSets = new Map(words.map((w) => [w.id, new Set([w.word, ...w.synonyms.map((s) => s.word), ...w.antonyms, ...(w.ladder ?? []), ...w.replaces.map((r) => `instead of ${r}`)].map((x) => x.toLowerCase()))])); // two better words for "good" could both match, so they never meet in one round
  /** Wrong options are other words worth learning, so skipping "silly" ones does not work. One hand-written trap may join them. */
  const byPos = new Map<string, typeof words>();
  for (const w of words) (byPos.get(w.pos) ?? byPos.set(w.pos, []).get(w.pos)!).push(w);
  const decoys = (w: (typeof words)[number], n: number, rng: Rng): string[] => {
    const mine = synSets.get(w.id)!, out: string[] = [], used = new Set(mine);
    for (const o of shuffle(byPos.get(w.pos)!, rng)) {
      if (out.length === n - 1) break;
      const theirs = synSets.get(o.id)!;
      if (o.id === w.id || Math.abs(o.level - w.level) > 2 || [...theirs].some((x) => used.has(x))) continue;
      out.push(o.word); theirs.forEach((x) => used.add(x));
    }
    const traps = shuffle(w.distractors.filter((d) => !used.has(d.toLowerCase())), rng);
    while (out.length < n && traps.length) out.push(traps.pop()!);
    return shuffle(out, rng);
  };
  for (const w of words) {
    const more = { href: `/words/${w.id}`, label: `More about "${w.word}"` };
    const m = { skill: "words" as const, tags: w.replaces.map((r) => `tired:${r}`), tagLabel: `better words than "${w.replaces[0]}"`, level: w.level, source: w.id };
    const nuance = (s: string) => w.synonyms.find((x) => x.word === s)?.nuance;
    add({ ...m, card: `${w.id}:syn`, kind: "choice" }, (rng, b) => { const s = pick(w.synonyms, rng); return { ...b, kind: "choice", prompt: "Pick the closest meaning", question: w.word, hindi: w.hindi, options: shuffle([s.word, ...decoys(w, 3, rng)], rng), answer: s.word, why: stop(`${capital(s.word)}: ${s.nuance}`), more }; });
    add({ ...m, card: `${w.id}:ant`, kind: "choice" }, (rng, b) => { const a = pick(w.antonyms, rng); return { ...b, kind: "choice", prompt: "Pick the opposite", question: w.word, hindi: w.hindi, options: shuffle([a, pick(w.synonyms, rng).word, ...decoys(w, 2, rng)], rng), answer: a, why: `"${capital(w.word)}" means ${stop(lower(w.meaning))} The opposite is "${a}".`, more }; });
    add({ ...m, card: `${w.id}:mean`, kind: "choice" }, (rng, b) => ({ ...b, kind: "choice", prompt: "Which word means this?", question: w.meaning, hindi: w.hindi, options: shuffle([w.word, ...decoys(w, 3, rng)], rng), answer: w.word, why: plain(w.examples[0]!.text), more }));
    add({ ...m, card: `${w.id}:recall`, kind: "type", level: Math.min(5, w.level + 1) }, (rng, b) => { const ex = pick(w.examples, rng); const form = ex.text.match(/\*\*(.+?)\*\*/)![1]!; return { ...b, kind: "type", prompt: `Type the missing word: ${lower(w.meaning).replace(/\.$/, "")}`, question: ex.text.replace(/\*\*.+?\*\*/, "____"), answers: [form], hint: maskWord(form), why: w.watchOut ?? stop(`${capital(w.synonyms[0]!.word)}: ${w.synonyms[0]!.nuance}`), more }; });
    add({ ...m, card: `${w.id}:multi`, kind: "multi" }, (rng, b) => { const right = sample(w.synonyms, Math.min(3, w.synonyms.length), rng).map((s) => s.word); return { ...b, kind: "multi", prompt: `Tap every word close to "${w.word}"`, question: w.word, options: shuffle([...right, ...decoys(w, 4, rng)], rng), answers: right, why: right.map((r) => stop(`${capital(r)}: ${nuance(r)}`)).join(" "), more }; });
    if (w.ladder) add({ ...m, card: `${w.id}:ladder`, kind: "ladder" }, (_, b) => ({ ...b, kind: "ladder", prompt: "Order from weakest to strongest", steps: w.ladder!, why: `Strongest: "${w.ladder!.at(-1)}". Use it only when you can prove it.`, more }));
    // Linkers mean too nearly the same thing to make a fair matching round.
    if (w.pos !== "linker") add({ ...m, card: `${w.id}:syn`, kind: "match" }, (rng, b) => {
      const pairs = [{ left: w.word, right: pick(w.synonyms, rng).word }];
      const taken = new Set(synSets.get(w.id));
      for (const o of shuffle(words, rng)) {
        if (pairs.length === 5) break;
        if (o.id === w.id || o.pos !== w.pos || [...synSets.get(o.id)!].some((x) => taken.has(x))) continue;
        pairs.push({ left: o.word, right: pick(o.synonyms, rng).word });
        synSets.get(o.id)!.forEach((x) => taken.add(x));
      }
      return { ...b, kind: "match", prompt: "Match the words that mean nearly the same", pairs, why: stop(`"${capital(w.word)}" means ${lower(w.meaning)}`), more };
    });
    add({ ...m, card: `${w.id}:say`, kind: "say", skill: "fluency", tags: [`tired:${w.replaces[0]}`] }, (rng, b) => { const ex = pick(w.examples, rng); const form = ex.text.match(/\*\*(.+?)\*\*/)![1]!; return { ...b, kind: "say", prompt: "Say it like you mean it", text: plain(ex.text), focus: form, tip: `Give "${form}" the strongest beat.`, more }; });
  }
  for (const u of lib.upgrades ?? []) {
    const m = { skill: "words" as const, tags: ["tired:very", `tired:${u.weak.split(" ").at(-1)}`], tagLabel: "one strong word instead of \"very\"", level: u.level, source: u.id };
    const [before, after] = splitAt(u.sentence, u.weak);
    const an = /\b(a|an)\s+$/i.test(before);
    add({ ...m, card: `${u.id}:pick`, kind: "choice" }, (rng, b) => ({ ...b, kind: "choice", prompt: `Swap "${u.weak}" for something stronger`, question: u.sentence, options: shuffle([u.strong, ...sample(u.distractors, 3, rng)], rng), answer: u.strong, why: `${capital(u.weak)}: ${[u.strong, ...u.alternatives].join(", ")}.${an ? " Check a / an when you swap the word." : ""}` }));
    add({ ...m, card: `${u.id}:type`, kind: "type", level: Math.min(5, u.level + 1) }, (_, b) => ({ ...b, kind: "type", prompt: `Say "${u.weak}" in a stronger way`, question: an ? `${u.weak} = ____` : `${before}____${after}`, answers: [u.strong, ...u.alternatives], hint: maskWord(u.strong), why: `${capital(u.weak)}: ${[u.strong, ...u.alternatives].join(", ")}.` }));
  }
  for (const p of lib.pairs ?? []) {
    const skill: Skill = MONEY_WORDS.test(`${p.a} ${p.b}`) ? "money" : "words";
    p.gaps.forEach((g, i) => { const [before, after] = g.text.split("___") as [string, string]; add({ card: `${p.id}:${i}`, kind: "gap", skill, tags: [p.id, "confusing-pairs"], tagLabel: `${p.a} or ${p.b}`, level: p.level, source: p.id }, (rng, b) => ({ ...b, kind: "gap", prompt: `${capital(p.a)} or ${p.b}?`, before, after, options: shuffle([g.answer, g.wrong], rng), answer: g.answer, why: g.why, more: { href: `/words/pairs#${p.id}`, label: "See the difference" } })); });
  }

  /* Grammar */
  for (const r of lib.grammar ?? []) {
    const skill: Skill = r.group === "articles" ? "articles" : "grammar";
    const more = { href: `/grammar/${r.id}`, label: r.title };
    r.drills.forEach((d, i) => {
      const m = { card: `${r.id}:${i}`, skill, tags: [r.id, `g-${r.group}`], tagLabel: r.title, level: d.level, source: r.id };
      if (d.kind === "gap") { const [before, after] = d.text.split("___") as [string, string]; const isArticle = d.options.includes("–"); add({ ...m, kind: "gap" }, (rng, b) => ({ ...b, kind: "gap", prompt: isArticle ? "a, an, the or nothing (–)?" : "Fill the gap", before, after, options: isArticle ? ["a", "an", "the", "–"].filter((o) => d.options.includes(o)).concat(d.options.filter((o) => !["a", "an", "the", "–"].includes(o))) : shuffle(d.options, rng), answer: d.answer, why: d.why, more })); }
      else if (d.kind === "fix") add({ ...m, kind: "fix" }, (_, b) => ({ ...b, kind: "fix", prompt: "One mistake is hiding here. Tap it.", wrong: d.wrong, right: d.right, badPart: d.badPart, goodPart: d.goodPart, why: d.why, more }));
      else add({ ...m, kind: "order" }, (rng, b) => ({ ...b, kind: "order", prompt: "Build the sentence", sentence: d.sentence, words: scramble(d.sentence.replace(/[.!?]$/, "").split(/\s+/), rng), why: d.why, more }));
    });
  }
  for (const p of lib.passages ?? []) {
    add({ card: `${p.id}:all`, kind: "passage", skill: "articles", tags: ["g-articles-passage", "g-articles"], tagLabel: "a / an / the in longer text", level: p.level, domain: p.domain, source: p.id }, (_, b) => ({ ...b, kind: "passage", prompt: "Tap each gap: a, an, the or nothing", title: p.title, parts: passageParts(p.text, p.reasons) }));
  }

  /* Jargon */
  const jargon = lib.jargon ?? [];
  const CAT = { ai: "AI", web: "website and app", marketing: "marketing", finance: "money", care: "care", data: "data" };
  for (const j of jargon) {
    const more = { href: `/jargon/${j.id}`, label: `More about "${j.term}"` };
    const m = { skill: (j.category === "finance" ? "money" : "simplify") as Skill, tags: [`jargon:${j.category}`], tagLabel: `${CAT[j.category]} words in plain English`, level: j.level, source: j.id };
    add({ ...m, card: `${j.id}:mean`, kind: "choice" }, (rng, b) => ({ ...b, kind: "choice", prompt: "What does it mean, in plain words?", question: j.term, hindiAfter: j.hindi, options: shuffle([j.plain, ...j.wrongMeanings], rng), answer: j.plain, why: j.analogy, more }));
    const near = jargon.filter((x) => x.category === j.category && x.id !== j.id);
    if (near.length >= 3) add({ ...m, card: `${j.id}:term`, kind: "choice" }, (rng, b) => ({ ...b, kind: "choice", prompt: "Which term is this?", question: j.plain, hindi: j.hindi, options: shuffle([j.term, ...sample(near, 3, rng).map((x) => x.term)], rng), answer: j.term, why: j.analogy, more }));
    add({ ...m, card: `${j.id}:line`, kind: "choice", level: Math.max(1, j.level - 1) }, (rng, b) => ({ ...b, kind: "choice", prompt: `Your client asks what "${j.term}" means. Pick the clearer answer.`, question: j.term, options: shuffle([j.clientLine, j.confusing], rng), answer: j.clientLine, why: j.analogy, more }));
    add({ ...m, card: `${j.id}:say`, kind: "say", tags: [...m.tags] }, (_, b) => ({ ...b, kind: "say", prompt: `Explain what "${j.term}" means to a client`, text: j.clientLine, tip: "Read it like advice to a friend, not like a manual.", more }));
  }

  /* Blueprints, hooks, phrases */
  for (const bp of lib.blueprints ?? []) {
    const m = { skill: (bp.stage === "money" ? "money" : "structure") as Skill, tags: [`stage:${bp.stage}`], tagLabel: STAGE_LABEL[bp.stage], level: bp.level, stage: bp.stage, domain: bp.domain, source: bp.id };
    const more = { href: `/blueprints/${bp.id}`, label: bp.title };
    add({ ...m, card: `${bp.id}:steps`, kind: "ladder" }, (_, b) => ({ ...b, kind: "ladder", prompt: `Put the plan in order: ${bp.title}`, steps: bp.steps.map((s) => s.label), why: bp.goal, more }));
    bp.swaps.forEach((s, i) => add({ ...m, card: `${bp.id}:swap${i}`, kind: "choice" }, (rng, b) => { const strong = fillSlots(s.strong, profile); return { ...b, kind: "choice", prompt: "Which line is stronger?", question: bp.title, options: shuffle([strong, fillSlots(s.weak, profile)], rng), answer: strong, why: s.why, more }; }));
  }
  for (const h of lib.hooks ?? []) {
    const m = { skill: "structure" as const, tags: ["stage:hook"], tagLabel: STAGE_LABEL.hook, level: h.level, stage: "hook" as const, domain: h.domain, source: h.id };
    add({ ...m, card: `${h.id}:pick`, kind: "choice" }, (rng, b) => ({ ...b, kind: "choice", prompt: "Which hook stops the scroll?", question: "Your next reel starts with…", options: shuffle([h.strong, h.weak], rng), answer: h.strong, why: `${stop(h.why)} Pattern: ${h.pattern}`, more: { href: "/social", label: "Hook library" } }));
  }
  for (const p of lib.phrases ?? []) {
    const m = { tags: [`stage:${p.stage}`], tagLabel: STAGE_LABEL[p.stage], level: p.level, stage: p.stage, domain: p.domain, source: p.id };
    const more = { href: `/phrases/${p.stage}`, label: `Phrases for ${STAGE_LABEL[p.stage]}` };
    add({ ...m, skill: p.stage === "money" ? "money" : "structure", card: `${p.id}:better`, kind: "choice" }, (rng, b) => ({ ...b, kind: "choice", prompt: "Which would you say to a client?", question: capital(STAGE_LABEL[p.stage]), hindiAfter: p.hindi, options: shuffle([p.text, p.insteadOf], rng), answer: p.text, why: p.tip, more }));
    add({ ...m, skill: "fluency", card: `${p.id}:say`, kind: "say" }, (_, b) => ({ ...b, kind: "say", prompt: "Listen, then say it", text: p.text, tip: p.tip, more }));
    add({ ...m, skill: "accent", card: `${p.id}:hear`, kind: "dictation", level: Math.min(5, p.level + 1) }, (_, b) => ({ ...b, kind: "dictation", prompt: "Type what you hear", say: p.text, why: p.tip, more }));
    const n = p.text.split(/\s+/).length;
    // Skip sentences whose halves could trade places and still be good English.
    if (!TWO_ORDERS.has(p.id) && n >= 5 && n <= 11 && !/[.!?,;:]\s|\b(and|or|than|when|if|before|after|because|while|then)\b/i.test(p.text)) add({ ...m, skill: "grammar", card: `${p.id}:order`, kind: "order", tags: ["g-word-order", `stage:${p.stage}`], tagLabel: "word order" }, (rng, b) => ({ ...b, kind: "order", prompt: `Build it: ${p.hindi}`, sentence: p.text, words: scramble(p.text.replace(/[.!?]$/, "").split(/\s+/), rng), why: p.tip, more }));
  }
  const trends = lib.trends ?? [];
  for (const t of trends) {
    const m = { skill: "words" as const, tags: ["trend"], tagLabel: "internet words", level: 3, source: t.id };
    const more = { href: "/social#words", label: "Internet word list" };
    add({ ...m, card: `${t.id}:fresh`, kind: "choice" }, (rng, b) => ({ ...b, kind: "choice", prompt: `Everyone writes "${t.word}". Which line feels fresher?`, question: t.word, options: shuffle([t.fresherExample, t.tiredExample], rng), answer: t.fresherExample, why: `Try: ${t.fresher.join(", ")}.`, more }));
    if (trends.length > 6) add({ ...m, card: `${t.id}:mean`, kind: "choice" }, (rng, b) => ({ ...b, kind: "choice", prompt: "What do people online mean by this?", question: t.word, options: shuffle([t.meaning, ...sample(trends.filter((x) => x.id !== t.id), 3, rng).map((x) => x.meaning)], rng), answer: t.meaning, why: `Fresher: ${t.fresher.join(", ")}.`, more }));
  }

  /* Accent */
  for (const s of lib.sounds ?? []) {
    const m = { skill: "accent" as const, tags: [s.id, `accent-${s.group}`], tagLabel: s.title, level: s.level, source: s.id };
    const more = { href: `/accent/${s.id}`, label: s.title };
    s.pairs.forEach((p, i) => add({ ...m, card: `${s.id}:pair${i}`, kind: "listen" }, (rng, b) => { const say = rng() < 0.5 ? p.a : p.b; return { ...b, kind: "listen", prompt: "Which word do you hear?", say, options: [p.a, p.b], answer: say, why: s.mouth[0], more }; }));
    s.sentences.forEach((t, i) => add({ ...m, card: `${s.id}:say${i}`, kind: "say" }, (_, b) => ({ ...b, kind: "say", prompt: `Practise: ${s.title}`, text: t, tip: s.mouth[0], more })));
  }
  for (const w of lib.stress ?? []) if (w.alsoHeard === undefined) add({ card: `${w.id}:tap`, kind: "stress", skill: "accent", tags: ["word-stress"], tagLabel: "word stress", level: w.level, source: w.id }, (_, b) => ({ ...b, kind: "stress", prompt: "Tap the strongest beat", word: w.word, syllables: w.syllables, stress: w.stress, sentence: w.sentence, why: w.note ?? `${w.syllables.map((x, i) => (i === w.stress ? x.toUpperCase() : x)).join("-")}. ${w.sentence}`, more: { href: "/accent/stress", label: "Word stress list" } }));
  for (const a of lib.aussie ?? []) {
    const m = { skill: "accent" as const, tags: ["aussie"], tagLabel: "Australian phrases", level: a.use === "client-safe" ? 2 : 3, source: a.id };
    add({ ...m, card: `${a.id}:mean`, kind: "choice" }, (rng, b) => ({ ...b, kind: "choice", prompt: "An Australian says this. What do they mean?", question: a.phrase, options: shuffle([a.meaning, ...a.wrongMeanings], rng), answer: a.meaning, why: `${stop(a.example)} ${{ "client-safe": "Safe to use with clients.", "casual-only": "Keep it for casual chats.", "understand-only": "Good to understand; better not to say yourself." }[a.use]}`, more: { href: "/accent/aussie", label: "Australian phrase book" } }));
  }
  return out;
}

/** Endless number drills, used beside the content packs. Each maker gives a new sum every time. */
export function numberMakers(): Maker[] {
  return NUMBER_TYPES.flatMap((type) => Array.from({ length: type === "lakh" ? 6 : 3 }, (_, i): Maker => {
    const level = 2 + (i % 3), kind = kindOfNumber(type);
    return { card: `num:mix-${type}${i}`, kind, skill: kind === "listen" ? "accent" : "money", tags: ["num"], tagLabel: "big numbers", level, source: `numbers-${type}${i}`, make: (rng) => numberExercise(rng, level, type) };
  }));
}

/** Phrases whose words also make another correct sentence. */
const TWO_ORDERS = new Set(["ph-discovery-lose-time", "ph-proof-eight-of-ten", "ph-conclusion-same-page"]);

type Base = Pick<Exercise, "id" | "card" | "skill" | "tag" | "tagLabel" | "level">;
/** End with a full stop unless there is already an ending. */
const stop = (s: string) => (/[.!?]["')]?$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);
const lower = (s: string) => (/^(I|[A-Z]{2,}|[A-Z][a-z]+ [A-Z])/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));

export function passageParts(text: string, reasons: string[]): PassagePart[] {
  const parts: PassagePart[] = [];
  let at = 0, k = 0;
  for (const m of text.matchAll(/\[\[(.+?)\]\]/g)) {
    if (m.index! > at) parts.push({ text: text.slice(at, m.index!) });
    parts.push({ answer: m[1]!, reason: reasons[k++] ?? "" });
    at = m.index! + m[0].length;
  }
  if (at < text.length) parts.push({ text: text.slice(at) });
  return parts;
}
