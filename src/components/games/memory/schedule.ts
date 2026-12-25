/** When to come back to a script. Read from past talks, so there is nothing extra to store or sync. */
import type { Domain, Stage } from "@/content/schema";
import type { StoryProfile } from "@/content/slots";
import { addDays, dayOf, daysBetween, type Day } from "@/engine/days";
import type { State } from "@/store/state";

export const STAGE_NAMES: Record<Stage, string> = { intro: "Introduce", discovery: "Ask", explain: "Explain", features: "Features", money: "Money", proof: "Proof", objection: "Doubts", conclusion: "Conclude", closing: "Close", followup: "Follow up", vision: "Vision", hook: "Social" };

/** Longer gaps each time: remembering just before you forget is what makes it stay. */
const GAPS = [1, 3, 7, 21, 60];
export const LOOKED = " (looked at the script)";
export const lockTag = (key: string) => `lock:${key}`;

export interface LockState { /** Different days on which you said it from memory. */ times: number; last?: Day; next?: Day; due: boolean; /** Days until the next visit; 0 or less = now. */ inDays: number }
export function lockState(s: Pick<State, "talks" | "attempts">, key: string, title: string, now: number): LockState {
  const days = [...new Set([
    ...s.talks.filter((t) => t.game === "brain-lock" && t.title === title).map((t) => dayOf(t.at)),
    ...s.attempts.filter((a) => a.tag === lockTag(key)).map((a) => dayOf(a.at)),
  ])].sort();
  const last = days.at(-1);
  if (!last) return { times: 0, due: false, inDays: 0 };
  const next = addDays(last, GAPS[Math.min(days.length, GAPS.length) - 1]!), inDays = daysBetween(dayOf(now), next);
  return { times: days.length, last, next, due: inDays <= 0, inDays };
}
export const inDaysText = (n: number) => (n <= 0 ? "today" : n === 1 ? "tomorrow" : n < 14 ? `in ${n} days` : n < 50 ? `in ${Math.round(n / 7)} weeks` : `in ${Math.round(n / 30)} months`);
/** The visits still to come, as text, starting after `times` visits. */
export const comingVisits = (times: number) => { let sum = 0; return GAPS.slice(Math.min(times, GAPS.length) - 1, Math.min(times, GAPS.length) + 2).map((g) => inDaysText((sum += g))); };

/** What the learner sells, read from their own words in My Story. */
export function domainsFrom(p: StoryProfile): Domain[] {
  const t = `${p.service ?? ""} ${p.audience ?? ""} ${p.project ?? ""}`.toLowerCase();
  const out: Domain[] = [];
  if (/\b(ai|agents?|automation|automations|assistants?|chatbots?|bots?|receptionist)\b/.test(t)) out.push("ai");
  if (/market|social|content|\bads?\b|brand|campaign|seo|leads?\b/.test(t)) out.push("marketing");
  if (/web|\bapps?\b|software|saas|dashboard|platform|shop/.test(t)) out.push("web");
  if (/\bcare\b|ndis|clinic|support work|disab|aged/.test(t)) out.push("care");
  return out;
}
