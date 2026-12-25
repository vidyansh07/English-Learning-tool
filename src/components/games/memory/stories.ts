/** Shared facts about stories: names, colours, level, and what the learner has done with each one. */
import type { Colour } from "@/components/ui";
import type { Domain, Story } from "@/content/schema";
import { seeded } from "@/engine/random";
import type { State } from "@/store/state";
import { domainsFrom } from "./schedule";

export const DOMAIN_INFO: Record<Domain, { name: string; colour: Colour }> = { ai: { name: "AI", colour: "lagoon" }, marketing: { name: "Marketing", colour: "wattle" }, web: { name: "Web and apps", colour: "reef" }, care: { name: "Care", colour: "gum" }, general: { name: "Any business", colour: "jacaranda" } };
export const levelName = (n: number) => (n <= 2 ? "Easier" : n === 3 ? "Medium" : "Harder");
export const storyTag = (id: string) => `story:${id}`;
export const readMinutes = (s: Pick<Story, "paragraphs">) => Math.max(1, Math.round(s.paragraphs.join(" ").split(/\s+/).length / 125));

/** With this many points heard, the listener got the story. */
export const TOLD = 3;
/** Good English about something else is not a retelling, so the score can only grow with the points that were heard. */
export const retellCap = (s: Pick<Story, "keyPoints">) => (covered: number) => 35 + (65 * covered) / s.keyPoints.length;
export const retellTitle = (hits: number, total: number) => (hits === total ? "You told the whole story" : hits >= TOLD ? "You told most of the story" : hits ? "Part of the story came through" : "I did not hear this story");

/** Best retelling score, or 0 when only the questions were done, or null when it is new. */
export function storyDone(s: Pick<State, "talks" | "attempts">, story: Pick<Story, "id" | "title">): number | null {
  const talks = s.talks.filter((t) => t.game === "story-retell" && t.title === story.title);
  if (talks.length) return Math.max(...talks.map((t) => t.overall));
  return s.attempts.some((a) => a.tag === storyTag(story.id)) ? 0 : null;
}
/** The same story all day, a new one first, and closer to the learner's own work when possible. */
export function storyOfDay<T extends Pick<Story, "id" | "title" | "domain" | "stage" | "level">>(list: T[], s: State, day: string, stage?: string): T | undefined {
  const here = stage ? list.filter((x) => x.stage === stage) : list, pool = here.length ? here : list, mine = domainsFrom(s.profile.value);
  // Work done today must not change today's story.
  const past = { talks: s.talks.filter((t) => t.at < new Date(`${day}T00:00`).getTime()), attempts: s.attempts.filter((a) => a.at < new Date(`${day}T00:00`).getTime()) };
  const cost = (x: T) => (storyDone(past, x) === null ? 0 : 10) + (mine.includes(x.domain) || x.domain === "general" ? 0 : 1.5) + (stage ? 0 : seeded(`${day}:${x.id}`)() * 4) + x.level * 0.2;
  return [...pool].sort((a, b) => cost(a) - cost(b))[0];
}
