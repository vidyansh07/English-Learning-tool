/** Rules for Client Chat and what we know about the practice clients. No React here, so it is easy to test. */
import type { Mood } from "@/components/art/Animal";
import type { Colour } from "@/components/ui";
import type { KeyPoint, Persona, Scenario, Skill, Stage } from "@/content/schema";
import { SLOT_INFO, type StoryProfile } from "@/content/slots";
import { STAGE_LABEL } from "@/engine/makers";
import { analyseTalk } from "@/engine/speech";
import { capital, tokens } from "@/engine/text";
import type { State } from "@/store/state";

export type Turn = Scenario["turns"][number];
export type Option = Turn["options"][number];
export type Quality = Option["quality"];

/* ---------- Words on screen ---------- */
export const stageName = (s: Stage) => capital(STAGE_LABEL[s]);
export const MOOD_INFO: Record<Persona["mood"], { label: string; colour: Colour; tip: string }> = {
  friendly: { label: "Friendly", colour: "gum", tip: "Start with people, then the product. A friendly client still wants a clear next step, so ask for one." },
  busy: { label: "Busy", colour: "bottlebrush", tip: "Give the answer first and the reason second. One sentence each. Then stop." },
  sceptical: { label: "Sceptical", colour: "jacaranda", tip: "Make a small claim and show the working. Say what you do not know before they find it." },
  confused: { label: "New to tech", colour: "wattle", tip: "Compare each idea with something from their own shop. One new idea at a time." },
  "price-focused": { label: "Price-focused", colour: "wattle", tip: "Say the price calmly, then stay quiet. If the price goes down, something else has to come out." },
  technical: { label: "Technical", colour: "reef", tip: "Name the steps in order and give exact numbers. \"I don't know, I'll find out\" is a strong answer." },
  nervous: { label: "Careful", colour: "lagoon", tip: "Name the worry before you answer it. Exact facts calm people more than \"don't worry\"." },
  chatty: { label: "Chatty", colour: "gum", tip: "Enjoy the story, then bring it back with one question. Write each extra idea on a list for later." },
};
export const EFFORT = ["", "Easy to talk to", "Easy to talk to", "Wants clear answers", "Hard to convince", "Hardest of all"] as const;
export const firstName = (p: Persona) => p.name.split(" ")[0]!;

/** The scripts introduce the learner as Sam from Brightdesk (the sample answers in My Story). Use the real names when we have them. */
export function personalise<T>(item: T, me: StoryProfile): T {
  const put = (json: string, sample: string, mine?: string) => (mine?.trim() ? json.replace(new RegExp(`\\b${sample}\\b`, "g"), () => JSON.stringify(mine.trim()).slice(1, -1)) : json);
  return JSON.parse(put(put(JSON.stringify(item), SLOT_INFO.name.sample, me.name), SLOT_INFO.business.sample, me.business)) as T;
}

/* ---------- Trust ---------- */
export const START_TRUST = 40;
export const WIN_TRUST = 65;
/** Every best reply takes an equal step from 40 to 100; an okay one takes a quarter step; a harmful one steps back. */
export function trustChange(q: Quality, turns: number, own = false): number {
  const step = (100 - START_TRUST) / turns;
  // In the learner's own words we only know which key words we heard, so a miss costs half.
  return q === 2 ? step : q === 1 ? step / 4 : own ? -step / 2 : -step;
}
/** One answered turn. */
export interface Answer { quality: Quality; text: string; own?: Heard; option?: Option; change: number }
export const trustAfter = (answers: Pick<Answer, "change">[]) => Math.round(Math.min(100, Math.max(0, answers.reduce((t, a) => t + a.change, START_TRUST))));
export const trustWord = (t: number) => (t >= 85 ? "On your side" : t >= WIN_TRUST ? "Warming to you" : t >= START_TRUST ? "Listening" : t >= 25 ? "Unsure" : "Ready to leave");
export const trustColour = (t: number): Colour => (t >= WIN_TRUST ? "gum" : t >= 35 ? "wattle" : "bottlebrush");
/** The face for a trust level. `last` is the most recent change, so one bad line shows at once. */
export const faceFor = (t: number, last?: number): Mood => (last !== undefined && last < 0 ? "oops" : t >= 90 ? "wow" : t >= WIN_TRUST ? "happy" : t >= 35 ? "calm" : "oops");

export const QUALITY_INFO: Record<Quality, { title: string; colour: Colour; icon: string }> = {
  2: { title: "That built trust", colour: "gum", icon: "check" },
  1: { title: "Okay, but there is a stronger line", colour: "wattle", icon: "bulb" },
  0: { title: "That cost you trust", colour: "bottlebrush", icon: "x" },
};

/* ---------- Saying it yourself ---------- */
export const OWN_TITLE: Record<Quality, string> = { 2: "You covered everything", 1: "You covered part of it", 0: "I did not hear the main point" };
export interface Heard { points: { label: string; hit: boolean }[]; quality: Quality }
/** All points = best, some = okay, none = trust goes down. Very short answers can be okay at most. */
export function judgeOwnWords(text: string, keyPoints: KeyPoint[]): Heard {
  const words = tokens(text), points = analyseTalk({ text, seconds: 60, typed: true, keyPoints }).covered; // hears a point the same way as the scorecard
  const hits = points.filter((p) => p.hit).length;
  return { points, quality: hits === 0 ? 0 : hits === points.length && words.length >= 5 ? 2 : 1 };
}
/**
 * The scripted reactions answer the scripted lines, so they would sound odd after a learner's own words.
 * These short ones fit any answer.
 */
const OWN_REACTIONS: Record<Persona["mood"], [bad: string, okay: string, best: string]> = {
  friendly: ["Oh. I'm not sure that answers it, sorry.", "Okay, I think I follow. Mostly.", "That's really clear, thank you."],
  busy: ["That's not what I asked.", "Right. Keep going, but quicker.", "Good. That's an answer."],
  sceptical: ["Hmm. That doesn't answer my question.", "I see. Partly.", "That's fair. Go on."],
  confused: ["Sorry, I'm lost.", "I think I've got half of that.", "Oh, I see. Even I can follow that."],
  "price-focused": ["Lovely words. But that's not my question.", "Maybe. I'm still thinking about it.", "All right. That I understand."],
  technical: ["That doesn't answer the question.", "Partly. What about the rest?", "Clear. Next question."],
  nervous: ["I'm still a bit worried, to be honest.", "Okay. That helps a little.", "Thank you. That does make me feel better."],
  chatty: ["Ha. You've lost me there.", "Yeah, nearly. I get the idea.", "Yes! Now we're talking."],
};
export const ownReaction = (mood: Persona["mood"], q: Quality) => OWN_REACTIONS[mood][q];

/* ---------- Results ---------- */
export const chatTag = (scenarioId: string) => `scenario:${scenarioId}`;
export const skillFor = (stage: Stage): Skill => (stage === "money" ? "money" : "structure");
/** `trust` is the best final trust, 0–100. */
export interface Best { plays: number; trust: number }
/** Best result per scenario, read from the saved attempts (a chat is saved with score = trust / 100). */
export function bestChats(s: Pick<State, "attempts">): Map<string, Best> {
  const out = new Map<string, Best>();
  for (const a of s.attempts) {
    if (a.game !== "client-chat" || !a.tag.startsWith("scenario:")) continue;
    const id = a.tag.slice(9), old = out.get(id);
    out.set(id, { plays: (old?.plays ?? 0) + 1, trust: Math.max(old?.trust ?? 0, Math.round(a.score * 100)) });
  }
  return out;
}
export const isWon = (b?: Best) => Boolean(b && b.trust >= WIN_TRUST);
export const starsFor = (trust: number) => (trust >= 95 ? 3 : trust >= WIN_TRUST ? 2 : 1);

/** Live calls are saved as talks. The title starts with the client's name so we can find them again. */
export const liveTitle = (p: Persona, s?: Scenario) => `${p.name}: ${s ? s.title : "open call"}`;
export function bestLive(s: Pick<State, "talks">, p: Persona): { calls: number; best: number } {
  const mine = s.talks.filter((t) => t.game === "role-play" && t.title.startsWith(`${p.name}:`));
  return { calls: mine.length, best: Math.max(0, ...mine.map((t) => t.overall)) };
}
/** The next scenario to offer: not won yet, closest to the learner's level. */
export function nextScenario(list: Scenario[], best: Map<string, Best>, level: number): Scenario | undefined {
  const rank = (s: Scenario) => (isWon(best.get(s.id)) ? 100 : 0) + Math.abs(s.level - level) + (best.get(s.id)?.plays ?? 0) * 0.1;
  return [...list].sort((a, b) => rank(a) - rank(b))[0];
}
