/** Turns a blueprint script into sentences with marked facts and power words. Pure, tested without a browser. */
import type { Slot } from "@/content/schema";
import { fillSlots, SLOT_INFO, type StoryProfile } from "@/content/slots";

export interface Piece { text: string; slot?: Slot; power?: boolean }
export interface Sentence { text: string; pieces: Piece[] }
export interface Script { text: string; paragraphs: Sentence[][]; slots: Slot[] }

export function readScript(raw: string, powerWords: string[], profile: StoryProfile = {}): Script {
  // Fill one slot at a time so we know exactly where each fact landed.
  const facts: { from: number; to: number; slot: Slot }[] = [];
  let text = "", at = 0;
  for (const m of raw.matchAll(/\{([a-z]+)\}/g)) {
    if (!(m[1]! in SLOT_INFO)) continue;
    const before = raw.slice(0, m.index), end = m.index + m[0].length;
    text += raw.slice(at, m.index);
    const value = fillSlots(raw.slice(0, end), profile).slice(fillSlots(before, profile).length);
    facts.push({ from: text.length, to: text.length + value.length, slot: m[1] as Slot });
    text += value;
    at = end;
  }
  text += raw.slice(at);

  const power: { from: number; to: number }[] = [];
  const low = text.toLowerCase();
  for (const p of powerWords) {
    const needle = fillSlots(p, profile).toLowerCase(), i = low.indexOf(needle);
    if (i >= 0 && !power.some((x) => i < x.to && i + needle.length > x.from)) power.push({ from: i, to: i + needle.length });
  }
  const cuts = [...new Set([...facts, ...power].flatMap((x) => [x.from, x.to]))].sort((a, b) => a - b);
  const pieces = (from: number, to: number): Piece[] => {
    const edges = [from, ...cuts.filter((c) => c > from && c < to), to];
    return edges.slice(1).map((end, i) => {
      const start = edges[i]!;
      return { text: text.slice(start, end), slot: facts.find((f) => start >= f.from && end <= f.to)?.slot, power: power.some((f) => start >= f.from && end <= f.to) || undefined };
    });
  };
  const paragraphs: Sentence[][] = [];
  for (const para of text.matchAll(/[^\n]+/g)) {
    const line: Sentence[] = [];
    for (const m of para[0].matchAll(/.+?(?:[.!?]+["'’”)]*(?=\s|$)|$)\s*/g)) {
      const from = para.index + m.index;
      if (m[0].trim()) line.push({ text: m[0].trim(), pieces: pieces(from, from + m[0].length) });
    }
    if (line.length) paragraphs.push(line);
  }
  return { text, paragraphs, slots: [...new Set(facts.map((f) => f.slot))] };
}

/** Word-by-word difference between a wrong and a right sentence, so the eye lands on the change. */
export function diffWords(wrong: string, right: string): { wrong: { text: string; hit: boolean }[]; right: { text: string; hit: boolean }[] } {
  const a = wrong.split(/\s+/), b = right.split(/\s+/);
  const same = (x: string, y: string) => x.toLowerCase().replace(/[^\p{L}\p{N}']/gu, "") === y.toLowerCase().replace(/[^\p{L}\p{N}']/gu, "") && (x.replace(/[^,?]/g, "") === y.replace(/[^,?]/g, ""));
  const t = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) t[i]![j] = same(a[i]!, b[j]!) ? t[i + 1]![j + 1]! + 1 : Math.max(t[i + 1]![j]!, t[i]![j + 1]!);
  const w: { text: string; hit: boolean }[] = [], r: { text: string; hit: boolean }[] = [];
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && same(a[i]!, b[j]!)) { w.push({ text: a[i++]!, hit: false }); r.push({ text: b[j++]!, hit: false }); }
    else if (j >= b.length || (i < a.length && t[i + 1]![j]! >= t[i]![j + 1]!)) w.push({ text: a[i++]!, hit: true });
    else r.push({ text: b[j++]!, hit: true });
  }
  return { wrong: join(w), right: join(r) };
}
/** Join neighbours of the same type into one piece, spaces included. */
function join(list: { text: string; hit: boolean }[]) {
  const out: { text: string; hit: boolean }[] = [];
  for (const x of list) { const last = out.at(-1); if (last && last.hit === x.hit) last.text += ` ${x.text}`; else out.push({ ...x }); }
  return out;
}
