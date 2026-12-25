/** Cross-field checks that a plain schema cannot express. Returns human-readable problems. */
import { PACKS, SLOTS, type PackName, type PackItem, type KeyPoint } from "./schema.ts";
import { slotsIn, fillSlots } from "./slots.ts";

const norm = (s: string) => s.toLowerCase().replace(/[’]/g, "'").replace(/\s+/g, " ").trim();
const count = (hay: string, needle: string) => (needle ? hay.split(needle).length - 1 : 0);
const dupes = (list: string[]) => list.map(norm).filter((x, i, a) => a.indexOf(x) !== i);
const words = (s: string) => norm(s).replace(/[^a-z0-9'%$ -]/g, "").split(" ").filter(Boolean);
/** Loose stem: enough to see that "clarifying" contains "clarify". */
const stem = (w: string) => norm(w).replace(/(ies|ied|ying|ing|ed|es|s|y|e)$/, "");

export const PASSAGE_RE = /\[\[(a|an|the|–|A|An|The)\]\]/g;

function cues(points: KeyPoint[], source: string | null, out: string[]) {
  for (const p of points) {
    for (const c of p.cues) if (c !== c.toLowerCase()) out.push(`cue "${c}" must be lower case`);
    if (dupes(p.cues).length) out.push(`key point "${p.label}" repeats a cue`);
    if (source && !p.cues.some((c) => norm(source).includes(c))) out.push(`model text never satisfies key point "${p.label}" (none of its cues appear)`);
  }
}

type Checks = { [P in PackName]?: (item: PackItem<P>, out: string[]) => void };

const checks: Checks = {
  words(w, out) {
    const syn = w.synonyms.map((s) => norm(s.word));
    const ant = w.antonyms.map(norm);
    for (const d of w.distractors.map(norm)) if (syn.includes(d) || ant.includes(d) || d === norm(w.word) || w.replaces.map(norm).includes(d) || w.ladder?.map(norm).includes(d)) out.push(`distractor "${d}" is also an answer`);
    if (dupes([w.word, ...syn, ...ant]).length) out.push("word, synonyms and antonyms overlap");
    if (dupes(w.distractors).length) out.push("repeated distractor");
    if (w.ladder && !w.ladder.map(norm).includes(norm(w.word))) out.push("ladder must include the word itself");
    if (w.ladder && dupes(w.ladder).length) out.push("ladder repeats a word");
    for (const e of w.examples) {
      const marks = [...e.text.matchAll(/\*\*(.+?)\*\*/g)];
      if (marks.length !== 1) out.push(`example needs exactly one **word**: ${e.text}`);
      else if (!norm(marks[0]![1]!).includes(stem(w.word).slice(0, Math.max(3, stem(w.word).length - 2)))) out.push(`marked word "${marks[0]![1]}" is not a form of "${w.word}"`);
    }
    if (!/[\u0900-\u097F]/.test(w.hindi)) out.push("hindi must be in Devanagari");
  },
  upgrades(u, out) {
    if (count(norm(u.sentence), norm(u.weak)) !== 1) out.push(`sentence must contain "${u.weak}" exactly once`);
    const good = [u.strong, ...u.alternatives].map(norm);
    for (const d of u.distractors) if (good.includes(norm(d))) out.push(`distractor "${d}" is also correct`);
    if (dupes([u.strong, ...u.alternatives, ...u.distractors]).length) out.push("repeated option");
  },
  pairs(p, out) {
    for (const g of p.gaps) {
      if (count(g.text, "___") !== 1) out.push(`gap needs ___ once: ${g.text}`);
      if (norm(g.answer) === norm(g.wrong)) out.push(`answer equals wrong: ${g.text}`);
    }
  },
  grammar(g, out) {
    for (const d of g.drills) {
      if (d.kind === "gap") {
        if (count(d.text, "___") !== 1) out.push(`gap needs ___ once: ${d.text}`);
        if (!d.options.includes(d.answer)) out.push(`answer "${d.answer}" missing from options: ${d.text}`);
        if (dupes(d.options).length) out.push(`repeated option: ${d.text}`);
        if ((d.answer === "a" || d.answer === "an") && d.options.includes("a") && d.options.includes("an")) {
          const next = d.text.split("___")[1]!.trim().split(/\s/)[0]!;
          if (!next) out.push(`nothing after the article blank: ${d.text}`);
        }
      } else if (d.kind === "fix") {
        if (count(d.wrong, d.badPart) !== 1) out.push(`badPart "${d.badPart}" must appear exactly once in: ${d.wrong}`);
        const fixed = d.wrong.replace(d.badPart, d.goodPart).replace(/\s+/g, " ").replace(/\s+([.,?!])/g, "$1").trim();
        if (fixed !== d.right.replace(/\s+/g, " ").trim()) out.push(`replacing badPart gives "${fixed}" but right is "${d.right}"`);
      } else {
        const w = d.sentence.replace(/[.?!]$/, "").split(/\s+/);
        if (w.length < 4 || w.length > 13) out.push(`order drill needs 4–13 words: ${d.sentence}`);
      }
    }
    const kinds = new Set(g.drills.map((d) => d.kind));
    if (kinds.size < 2) out.push("use at least two kinds of drill");
    if (dupes(g.drills.map((d) => (d.kind === "gap" ? d.text : d.kind === "fix" ? d.wrong : d.sentence))).length) out.push("repeated drill");
  },
  passages(p, out) {
    const blanks = [...p.text.matchAll(PASSAGE_RE)];
    const any = count(p.text, "[[");
    if (any !== blanks.length) out.push("every blank must be [[a]], [[an]], [[the]] or [[–]] (case may differ)");
    if (blanks.length !== p.reasons.length) out.push(`${blanks.length} blanks but ${p.reasons.length} reasons`);
    for (const m of blanks) {
      const next = p.text.slice(m.index! + m[0].length).trim().split(/\s/)[0] ?? "";
      const a = m[1]!.toLowerCase();
      if (a === "a" && /^[aeio]/i.test(next) && !/^(one|once|eu|uni|use|user|ewe)/i.test(next)) out.push(`"a ${next}" looks wrong`);
      if (a === "an" && /^[bcdfgjkpqtvwyz]/.test(next)) out.push(`"an ${next}" looks wrong`);
    }
  },
  blueprints(b, out) {
    const all = [b.script, ...b.steps.map((s) => s.starter), ...b.swaps.flatMap((s) => [s.weak, s.strong]), b.prompt, b.goal, b.when].join(" ");
    for (const s of slotsIn(all)) if (!(SLOTS as readonly string[]).includes(s)) out.push(`unknown slot {${s}}`);
    for (const p of b.powerWords) if (!norm(b.script).includes(norm(p))) out.push(`power word "${p}" is not in the script`);
    cues(b.keyPoints, fillSlots(b.script), out);
    const n = words(fillSlots(b.script)).length;
    if (b.channel === "call" || b.channel === "video" || b.channel === "pitch") {
      const wpm = n / (b.seconds / 60);
      if (wpm < 95 || wpm > 175) out.push(`script is ${n} words for ${b.seconds}s = ${Math.round(wpm)} words a minute; aim for 110–160`);
    }
  },
  jargon(j, out) {
    if (j.taboo.some((t) => t !== t.toLowerCase())) out.push("taboo words must be lower case");
    if (dupes(j.taboo).length) out.push("repeated taboo word");
    if (dupes([j.plain, ...j.wrongMeanings]).length) out.push("a wrong meaning repeats the right one");
    if (!/[\u0900-\u097F]/.test(j.hindi)) out.push("hindi must be in Devanagari");
  },
  stories(s, out) {
    const body = s.paragraphs.join(" ");
    for (const v of s.vocab) if (!norm(body).includes(norm(v.word))) out.push(`vocab "${v.word}" is not in the story`);
    for (const q of s.questions) if (dupes(q.options).length) out.push(`repeated option: ${q.q}`);
    if (s.questions.length >= 4 && new Set(s.questions.map((q) => q.answer)).size === 1) out.push("answers are always in the same position");
    cues(s.keyPoints, body, out);
  },
  scenarios(s, out) {
    for (const t of s.turns) {
      const best = t.options.filter((o) => o.quality === 2);
      if (best.length !== 1) out.push(`exactly one best reply needed after: ${t.client}`);
      else cues(t.keyPoints, best[0]!.text, out);
    }
    if (new Set(s.turns.map((t) => t.options.findIndex((o) => o.quality === 2))).size === 1) out.push("the best reply is always in the same position");
  },
  stress(w, out) {
    if (norm(w.syllables.join("")) !== norm(w.word).replace(/[ -]/g, "")) out.push(`syllables join to "${w.syllables.join("")}", not "${w.word}"`);
    if (w.stress >= w.syllables.length || (w.alsoHeard ?? 0) >= w.syllables.length) out.push("stress index is out of range");
    if (w.alsoHeard === w.stress) out.push("alsoHeard equals stress");
    if (!norm(w.sentence).includes(norm(w.word))) out.push("sentence must contain the word");
  },
  sounds(s, out) {
    for (const p of s.pairs) if (norm(p.a) === norm(p.b)) out.push(`pair repeats "${p.a}"`);
    if ((s.group === "consonant" || s.group === "vowel") && s.pairs.length < 6) out.push("consonant and vowel lessons need at least 6 pairs");
  },
  aussie(a, out) {
    if (dupes([a.meaning, ...a.wrongMeanings]).length) out.push("a wrong meaning repeats the right one");
  },
  phrases(p, out) {
    if (norm(p.text) === norm(p.insteadOf)) out.push("insteadOf equals text");
    if (/[{}]/.test(p.text)) out.push("phrases may not use slots");
    if (!/[\u0900-\u097F]/.test(p.hindi)) out.push("hindi must be in Devanagari");
  },
  exam(x, out) {
    cues(x.keyPoints, x.modelAnswer, out);
    const n = words(x.modelAnswer).length;
    if (n > (x.talkSeconds / 60) * 180) out.push(`model answer (${n} words) does not fit in ${x.talkSeconds}s`);
  },
};

/** Validate one file's items. */
export function checkItems(pack: PackName, items: unknown): string[] {
  if (!Array.isArray(items)) return ["file must be a JSON array"];
  const problems: string[] = [];
  items.forEach((raw, i) => {
    const label = `${pack}[${i}] ${(raw as { id?: string })?.id ?? ""}`;
    const parsed = PACKS[pack].safeParse(raw);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) problems.push(`${label} · ${issue.path.join(".")}: ${issue.message}`);
      return;
    }
    const out: string[] = [];
    (checks[pack] as ((item: unknown, out: string[]) => void) | undefined)?.(parsed.data, out);
    problems.push(...out.map((o) => `${label} · ${o}`));
  });
  return problems;
}

/** Checks across a whole pack: unique ids and no copy-paste duplicates. */
export function checkPack(pack: PackName, items: { id: string }[]): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  for (const it of items) { if (ids.has(it.id)) problems.push(`${pack}: duplicate id ${it.id}`); ids.add(it.id); }
  const keyOf: Partial<Record<PackName, string>> = { words: "word", upgrades: "weak", jargon: "term", stress: "word", aussie: "phrase", phrases: "text", trends: "word", blueprints: "title", scenarios: "title", stories: "title", hooks: "strong", exam: "prompt" };
  const key = keyOf[pack];
  if (key) {
    const seen = new Set<string>();
    for (const it of items) { const v = norm(String((it as unknown as Record<string, unknown>)[key])); if (seen.has(v)) problems.push(`${pack}: "${v}" appears twice`); seen.add(v); }
  }
  return problems;
}
