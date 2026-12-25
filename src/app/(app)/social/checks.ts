/** Checks a message for one channel without any AI. Only things a rule can really see. */
import type { TrendWord } from "@/content/schema";
import { analyseTalk } from "@/engine/speech";
import { mentions, wordCount } from "@/engine/text";

export type Channel = "instagram" | "whatsapp" | "email" | "pitch";
export const CHANNEL_NAME: Record<Channel, string> = { instagram: "Instagram", whatsapp: "WhatsApp", email: "Email", pitch: "Said aloud" };
export interface Check { id: string; ok: boolean; title: string; detail: string; /** Words to change, and what to change them to. */ swaps?: { from: string; to: string }[] }
export interface Report { words: number; seconds: number; checks: Check[] }

const GREETING = /^(hi|hey|hello|dear|good (morning|afternoon|evening)|g'day|namaste|respected)\b[^.!?\n]{0,30}[,.!\n]\s*/i;
const ABOUT_ME = /^(i am|i'm|we are|we're|our (company|team|agency|business)|my name|welcome to|introducing|excited to|proud to|happy to announce|are you looking for|do you want to grow|in today's)\b/i;
const ASK = /\?|\b(book|reply|call me|call us|send me|send us|message (me|us)|dm|tap|save this|let me know|let us know|comment|sign up|visit|come along|join us|choose|tell me|tell us|try it|get in touch|ring me|ring us|say yes)\b/i;

/** The first line people see, without the subject line or the greeting. */
export function firstLine(text: string): string {
  const body = text.trim().replace(/^subject:[^\n]*\n+/i, "").replace(GREETING, "");
  return (body.match(/^[^\n.!?]*[.!?]*/)?.[0] ?? "").trim();
}

export function checkMessage(text: string, channel: Channel, trends: Pick<TrendWord, "word" | "tiredness" | "fresher">[] = []): Report {
  const words = wordCount(text), seconds = Math.max(1, Math.round(words / 2.3)), out: Check[] = [];
  const first = firstLine(text), long = wordCount(first), hooked = /\d|\?|\byou(r|'re|'ll)?\b/i.test(first);

  if (ABOUT_ME.test(first)) out.push({ id: "first", ok: false, title: "The first line is about you", detail: `“${clip(first)}” Start with the reader: their problem, a number, or a small true story.` });
  else if (long > 14) out.push({ id: "first", ok: false, title: `The first line has ${long} words`, detail: `Cut it to 12 or fewer. ${channel === "instagram" ? "Instagram hides the rest behind “more”." : "A short first line gets the second one read."}` });
  else out.push({ id: "first", ok: true, title: "The first line is short", detail: hooked ? "It has a number, a question or the word “you”, so the reader is in it." : "To make it pull harder, try a number, a question or the word “you”." });

  const limit = { instagram: [0, 90], whatsapp: [0, 60], email: [0, 140], pitch: [0, 85] }[channel][1]!;
  out.push(words > limit
    ? { id: "length", ok: false, title: `${words} words is long for ${channel === "pitch" ? "one breath of attention" : CHANNEL_NAME[channel]}`, detail: channel === "pitch" ? `That is about ${seconds} seconds. Aim for 30 to 40, near ${limit} words.` : `Aim for ${limit} or fewer. Cut the sentence that says something twice.` }
    : { id: "length", ok: true, title: `${words} words fits ${channel === "pitch" ? "a short pitch" : CHANNEL_NAME[channel]}`, detail: channel === "pitch" ? `About ${seconds} seconds at a calm speed.` : "Easy to read on a phone." });

  const report = analyseTalk({ text, seconds: 30, typed: true });
  const plain = report.tired.map((t) => ({ word: t.word, use: t.upgrades })), web = trends.filter((t) => t.tiredness >= 2 && mentions(text, t.word)).map((t) => ({ word: t.word, use: t.fresher }));
  const tired = [...web, ...plain.filter((p) => !web.some((w) => w.word === p.word))].slice(0, 5);
  out.push(tired.length
    ? { id: "tired", ok: false, title: tired.length === 1 ? "One tired word" : `${tired.length} tired words`, detail: "Readers have seen these too often. Swap them for something exact.", swaps: tired.map((t) => ({ from: t.word, to: t.use.slice(0, 2).map((u) => u.replace(/^\((.+)\)$/, "$1")).join(", or ") })) }
    : { id: "tired", ok: true, title: "No tired words found", detail: "Nothing here sounds copied from a hundred other posts." });

  if (report.corrections.length) out.push({ id: "grammar", ok: false, title: report.corrections.length === 1 ? "One thing to fix" : `${report.corrections.length} things to fix`, detail: report.corrections[0]!.why, swaps: report.corrections.slice(0, 4).map((c) => ({ from: c.wrong, to: c.right })) });

  const tail = text.trim().split(/(?<=[.!?])\s+|\n+/).slice(-4).join(" ");
  out.push(ASK.test(tail)
    ? { id: "ask", ok: true, title: "The reader knows what to do next", detail: "You end with a question or a clear step." }
    : { id: "ask", ok: false, title: "There is no next step", detail: channel === "instagram" ? "End with one small action: save this, or tell us your answer below." : "End with one easy question: “Does Thursday at ten suit you?”" });

  const shout = (text.match(/!/g) ?? []).length, caps = (text.match(/\b[A-Z]{4,}\b/g) ?? []).filter((w) => !["NDIS", "HTML", "ROAS", "SAAS"].includes(w));
  if (shout > 1 || caps.length) out.push({ id: "loud", ok: false, title: caps.length ? "Capital letters sound like shouting" : `${shout} exclamation marks`, detail: caps.length ? `Write “${caps[0]!.charAt(0) + caps[0]!.slice(1).toLowerCase()}” instead of “${caps[0]}”.` : "Keep one at most. Strong words do not need them." });
  return { words, seconds, checks: [...out.filter((c) => !c.ok), ...out.filter((c) => c.ok)] };
}
const clip = (s: string) => (s.length > 60 ? `${s.slice(0, 57).trim()}…` : s);

/* ---------- Hook patterns ---------- */
export type Part = { text: string } | { blank: string; n: number };
/** "How to [do a big job] in [a short time]" becomes text and blanks. */
export function patternParts(pattern: string): Part[] {
  let n = 0;
  return pattern.split(/(\[[^\]]+\])/).filter(Boolean).map((p) => (p.startsWith("[") ? { blank: p.slice(1, -1), n: n++ } : { text: p }));
}
/** Fill the blanks. Empty ones stay as [hints]; a sentence always starts with a capital. */
export function fillPattern(parts: Part[], values: string[]): string {
  const s = parts.map((p) => ("text" in p ? p.text : values[p.n]?.trim().replace(/[.\s]+$/, "") || `[${p.blank}]`)).join("");
  return s.replace(/(^['‘"“]?|[.!?]['’"”]?\s+['‘"“]?)([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());
}
