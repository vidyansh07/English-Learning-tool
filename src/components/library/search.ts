/** Ranked search over library entries. Pure, so it can be tested without a browser. */
import { editDistance } from "@/engine/text";
import type { Entry, Kind } from "./entries";

export interface Hit { entry: Entry; score: number }
const clean = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’‘`]/g, "'").replace(/["“”?!.,:;()]/g, " ").replace(/\s+/g, " ").trim();
const SMALL = new Set(["a", "an", "the", "or", "and", "to", "of", "in", "for", "is", "what", "how", "do", "i", "say", "vs"]);

/** The words that must all be found. Small words count only when there is nothing else: "a or an" still works. */
export function queryWords(q: string): string[] {
  const all = clean(q).split(" ").filter(Boolean);
  const strong = all.filter((w) => !SMALL.has(w));
  return strong.length ? strong : all;
}
interface Ready { entry: Entry; title: string; keys: string[]; sub: string; body: string; hindi: string }
const prepared = new WeakMap<Entry, Ready>();
function prep(entry: Entry): Ready {
  let r = prepared.get(entry);
  if (!r) prepared.set(entry, (r = { entry, title: clean(entry.title), keys: entry.keys.map(clean), sub: clean(entry.sub), body: clean(entry.body), hindi: entry.hindi ?? "" }));
  return r;
}
const starts = (text: string, w: string) => (w.length === 1 ? whole(text, w) : text.startsWith(w) || text.includes(` ${w}`) || text.includes(`-${w}`));
const whole = (text: string, w: string) => text === w || ` ${text} `.includes(` ${w} `);
/** A reader who types "good" wants words first; a phrase that only contains it comes later. */
const LEAN: Record<Kind, number> = { word: 6, rule: 5, jargon: 5, pair: 4, very: 4, blueprint: 3, phrase: 1, story: 1, aussie: 2, trend: 2, hook: 0, sound: 1, stress: 0 };

function scoreOf(r: Ready, q: string, words: string[]): number {
  if (/[\u0900-\u097f]/.test(q)) return r.hindi.includes(q) ? 70 - Math.min(20, r.hindi.length - q.length) : 0;
  let s = 0;
  if (r.title === q) s = 100;
  else if (r.keys.includes(q)) s = 78;
  else if (r.title.startsWith(q)) s = 72;
  else if (whole(r.title, q)) s = 64;
  else if (r.keys.some((k) => k.startsWith(q))) s = 54;
  else if (starts(r.title, q)) s = 50;
  else if (words.every((w) => starts(r.title, w))) s = 46;
  else if (words.every((w) => starts(r.title, w) || r.keys.some((k) => starts(k, w)))) s = 38;
  else if (words.every((w) => starts(r.title, w) || starts(r.sub, w) || r.keys.some((k) => starts(k, w)))) s = 26;
  else if (words.every((w) => starts(r.title, w) || starts(r.sub, w) || starts(r.body, w) || r.keys.some((k) => starts(k, w)))) s = 14;
  return s ? s + LEAN[r.entry.kind] - Math.min(8, r.title.length / 12) : 0;
}
export function searchEntries(entries: Entry[], query: string): Hit[] {
  const q = clean(query);
  if (!q) return [];
  const words = queryWords(q), hits: Hit[] = [];
  for (const e of entries) { const score = scoreOf(prep(e), q, words); if (score > 0) hits.push({ entry: e, score }); }
  return hits.sort((a, b) => b.score - a.score || a.entry.title.length - b.entry.title.length);
}
/** Close spellings for a search that found nothing: "reveneu" → "Revenue". */
export function didYouMean(entries: Entry[], query: string, max = 4): string[] {
  const q = clean(query);
  if (q.length < 3) return [];
  const best = new Map<string, number>();
  for (const e of entries) {
    if (e.kind === "phrase" || e.kind === "hook" || e.kind === "story") continue;
    for (const name of [e.title, ...e.keys]) {
      const n = clean(name);
      if (Math.abs(n.length - q.length) > 2 || n.length > 24) continue;
      const d = editDistance(n, q);
      if (d <= Math.max(1, Math.floor(q.length / 3)) && d < (best.get(name.toLowerCase()) ?? 9)) best.set(name.toLowerCase(), d);
    }
  }
  return [...best].sort((a, b) => a[1] - b[1]).slice(0, max).map(([n]) => n);
}
/** Cut a text into plain and highlighted pieces. */
export function highlight(text: string, query: string): { text: string; on: boolean }[] {
  const words = [...new Set([clean(query), ...queryWords(query)])].filter(Boolean).sort((a, b) => b.length - a.length);
  if (!words.length) return [{ text, on: false }];
  const re = new RegExp(`(?<![\\p{L}\\p{M}])(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "giu");
  const out: { text: string; on: boolean }[] = [];
  let at = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > at) out.push({ text: text.slice(at, m.index), on: false });
    out.push({ text: m[0], on: true });
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push({ text: text.slice(at), on: false });
  return out;
}
