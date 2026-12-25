import type { Skill } from "@/content/schema";
export type CoachId = "kooka" | "quill" | "platy" | "wombat" | "lyra" | "roo";
export interface Coach { id: CoachId; name: string; animal: string; job: string; skills: Skill[]; line: string }
/** The coaching team. Each animal has a reason: lyrebirds really do copy any sound they hear. */
export const COACHES: Record<CoachId, Coach> = {
  kooka: { id: "kooka", name: "Kooka", animal: "Kookaburra", job: "Head coach: speaking and structure", skills: ["structure", "fluency"], line: "Say it out loud first. We fix it after." },
  quill: { id: "quill", name: "Quill", animal: "Echidna", job: "Grammar and a / an / the", skills: ["articles", "grammar"], line: "Small words, sharp points." },
  platy: { id: "platy", name: "Platy", animal: "Platypus", job: "Synonyms, opposites, stronger words", skills: ["words"], line: "Why use one word when a better one is free?" },
  wombat: { id: "wombat", name: "Digby", animal: "Wombat", job: "Money talk and plain English", skills: ["money", "simplify"], line: "Dig until a ten-year-old would get it." },
  lyra: { id: "lyra", name: "Lyra", animal: "Lyrebird", job: "Accent and listening", skills: ["accent"], line: "I copy every sound I hear. Now you." },
  roo: { id: "roo", name: "Roo", animal: "Kangaroo", job: "Speed, streaks and boss rounds", skills: [], line: "Quick feet, quick words." },
};
export const coachFor = (skill: Skill): Coach => Object.values(COACHES).find((c) => c.skills.includes(skill)) ?? COACHES.kooka;
