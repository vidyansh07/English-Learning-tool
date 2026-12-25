/** The twelve moments of client work, in the order they usually happen. */
import type { Stage } from "@/content/schema";
import type { Colour } from "@/components/ui";

export interface StageInfo { id: Stage; title: string; line: string; colour: Colour; /** Who speaks first in the picture on the list page. */ part: "call" | "after" | "bigger" }
export const STAGE_INFO: StageInfo[] = [
  { id: "intro", title: "Introduce yourself", line: "Who you are, in one breath.", colour: "lagoon", part: "call" },
  { id: "discovery", title: "Ask and listen", line: "Find the real problem first.", colour: "reef", part: "call" },
  { id: "explain", title: "Explain your project", line: "Problem, answer, result.", colour: "lagoon", part: "call" },
  { id: "features", title: "Explain features", line: "What it does for them, not how clever it is.", colour: "jacaranda", part: "call" },
  { id: "money", title: "Talk about money", line: "Say the price and stay calm.", colour: "wattle", part: "call" },
  { id: "proof", title: "Show proof", line: "Real results in plain words.", colour: "gum", part: "call" },
  { id: "objection", title: "Handle doubt", line: "Agree with the worry, then answer it.", colour: "bottlebrush", part: "call" },
  { id: "conclusion", title: "Sum up", line: "The three things they should remember.", colour: "reef", part: "call" },
  { id: "closing", title: "Close", line: "Ask for the yes, then be quiet.", colour: "gum", part: "call" },
  { id: "followup", title: "Follow up", line: "Messages that get an answer.", colour: "lagoon", part: "after" },
  { id: "vision", title: "Share your vision", line: "For investors, partners and big days.", colour: "jacaranda", part: "bigger" },
  { id: "hook", title: "Hooks for social media", line: "First lines for reels and posts.", colour: "bottlebrush", part: "bigger" },
];
