/** The words around the numbers: a verdict that is earned, a reason for every low score, and a line to copy for every point that was not heard. */
import type { KeyPoint } from "@/content/schema";
import { countPhrases, times, type TalkReport, type TalkScores } from "@/engine/speech";
import { mentions, tokens } from "@/engine/text";

/** "Client-ready" needs somebody who read every sentence, so only a talk checked by the AI coach can get it. */
export const verdict = (n: number, checked = false) => (n >= 85 && checked ? "Client-ready" : n >= 70 ? "Solid" : n >= 50 ? "Getting there" : "First draft");
/** The words were heard, but they do not make sentences: no number says that well enough. */
export const notClear = (r: TalkReport) => r.focus.title === "Use full sentences";
/** Phrases are counted in small letters. */
export const written = (phrase: string) => phrase.replace(/\bi\b/g, "I");
export const LIMIT_LINE = "This quick check knows common slips. It can miss tense and article mistakes.";
/** Below this a score comes with its reason. */
export const LOW = 70;

const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
const total = (list: { count: number }[]) => list.reduce((n, x) => n + x.count, 0);
/** Too few words, or words that do not make sentences: nobody can judge the grammar then. */
export const noSentences = (r: TalkReport) => !r.corrections.length && r.scores.grammar < 55;

/** Why this part of the score is low, in a few words. */
export function reasonFor(key: keyof TalkScores, r: TalkReport): string {
  const missed = r.covered.filter((c) => !c.hit).length, slips = r.corrections.length, fillers = total(r.fillers), unsure = total(r.hedges), used = r.targets.filter((t) => t.hit).length;
  const why: string[] = [];
  if (key === "clarity") {
    if (unsure) why.push(`${many(unsure, "unsure phrase")}, such as "${written(r.hedges[0]!.word)}"`);
    if (missed) why.push(`${many(missed, "point")} I did not hear`);
    if (slips > 1) why.push(many(slips, "slip"));
    if (fillers > 1) why.push(many(fillers, "filler"));
  } else if (key === "words") {
    if (r.targets.length && used < r.targets.length) why.push(`${used} of ${r.targets.length} words from the list`);
    if (r.tired[0]) why.push(`"${r.tired[0].word}" ${times(r.tired[0].count)}`);
  } else if (key === "grammar") {
    if (slips) why.push(`${many(slips, "slip")} in ${r.words} words`);
  } else if (key === "fluency") {
    if (r.wpm < 100) why.push(`a slow ${r.wpm} words a minute`); else if (r.wpm > 165) why.push(`a fast ${r.wpm} words a minute`);
    if (fillers) why.push(many(fillers, "filler"));
    if (r.repeats.length) why.push(`"${r.repeats[0]} ${r.repeats[0]}" said twice`);
    if ((r.pauses ?? 0) > 2) why.push(`${r.pauses} long pauses`);
  } else if (missed) why.push(missed < r.covered.length ? `${r.covered.length - missed} of ${r.covered.length} points heard` : `${many(missed, "point")} I did not hear`);
  else if (r.signposts < 3) why.push("few words that lead the way, such as \"first\" or \"so that\"");
  if (!why.length) return r.words < 25 ? `only ${many(r.words, "word")} to go on` : noSentences(r) ? "few full sentences" : key === "words" ? "the same words came back often" : "";
  return why.slice(0, 2).join(", ");
}

/** The sentence of a strong answer that makes this point. */
export function sampleFor(model: string, point: KeyPoint): string | null {
  return model.split(/(?<=[.!?]["'”’]?)\s+/).find((line) => { const t = tokens(line); return point.cues.some((c) => mentions(t, c)); })?.trim() ?? null;
}

export type MarkKind = "fix" | "filler" | "tired" | "unsure";
export interface Piece { text: string; kind?: MarkKind }
/** Cuts a transcript into pieces, so slips, fillers, tired words and unsure phrases can be shown where they were said. */
export function markText(text: string, r: Pick<TalkReport, "fillers" | "tired" | "hedges">, slips: { index: number; wrong: string }[]): Piece[] {
  const spots: { from: number; to: number; kind: MarkKind }[] = slips.map((c) => ({ from: c.index, to: c.index + c.wrong.length, kind: "fix" as const }));
  const said = [...text.matchAll(/\S+/g)].flatMap((m) => tokens(m[0]).map((t) => ({ t, from: m.index, to: m.index + m[0].replace(/[.,!?;:]+$/, "").length })));
  const find = (phrase: string, kind: MarkKind) => {
    const p = phrase.split(" ");
    for (let i = 0; i + p.length <= said.length; i++) {
      if (!p.every((w, k) => said[i + k]!.t === w)) continue;
      // "What kind of" and "do you know" are normal English: ask the counter, with the words around it.
      if (kind === "filler" && !countPhrases(said.slice(Math.max(0, i - 1), i + p.length + 1).map((x) => x.t), [phrase]).length) continue;
      spots.push({ from: said[i]!.from, to: said[i + p.length - 1]!.to, kind });
    }
  };
  r.hedges.forEach((h) => find(h.word, "unsure")); r.fillers.forEach((f) => find(f.word, "filler")); r.tired.forEach((t) => find(t.word, "tired"));
  const rank: Record<MarkKind, number> = { fix: 0, unsure: 1, filler: 2, tired: 3 }, kept: typeof spots = [];
  for (const x of spots.sort((a, b) => rank[a.kind] - rank[b.kind] || a.from - b.from)) if (x.to > x.from && !kept.some((k) => x.from < k.to && k.from < x.to)) kept.push(x);
  const out: Piece[] = [];
  let at = 0;
  for (const x of kept.sort((a, b) => a.from - b.from)) { if (x.from > at) out.push({ text: text.slice(at, x.from) }); out.push({ text: text.slice(x.from, x.to), kind: x.kind }); at = x.to; }
  if (at < text.length) out.push({ text: text.slice(at) });
  return out;
}
