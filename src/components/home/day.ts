/** Small facts about "today" that several parts of the home page share. */
import type { Day } from "@/engine/days";
import type { State } from "@/store/state";

export type PartOfDay = "morning" | "day" | "evening" | "night";
export function partOfDay(now: number): PartOfDay {
  const h = new Date(now).getHours();
  return h >= 5 && h < 11 ? "morning" : h >= 11 && h < 17 ? "day" : h >= 17 && h < 21 ? "evening" : "night";
}
export function greeting(now: number, name?: string): string {
  const h = new Date(now).getHours();
  const hello = h >= 5 && h < 12 ? "Good morning" : h >= 12 && h < 17 ? "Good afternoon" : h >= 17 || h < 2 ? "Good evening" : "You are up late";
  return name?.trim() ? `${hello}, ${name.trim().split(/\s+/)[0]}` : hello;
}
export const minutesOf = (ms: number) => Math.round(ms / 60e3);

/** The day's plan is celebrated once, on whichever device finishes it. */
export const planKey = (day: Day) => `plan-done:${day}`;
export const planSeen = (s: Pick<State, "dismissed">, day: Day) => planKey(day) in s.dismissed;

/** Rounds and lessons started from this page come back to it when they end. */
export const fromToday = (href: string) => (/^\/(play|lesson)\//.test(href) ? `${href}${href.includes("?") ? "&" : "?"}from=/` : href);
