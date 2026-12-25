/** The practice clients for server pages. Calls are cut down to what these pages show, so the browser gets little to load. */
import personas from "@/content/generated/personas.json";
import scenarios from "@/content/generated/scenarios.json";
import type { Persona, Scenario } from "@/content/schema";

export type Call = Pick<Scenario, "id" | "title" | "stage" | "level" | "goal"> & { opening: string };
export interface Client { persona: Persona; calls: Call[] }

const all = scenarios as unknown as Scenario[];
export const CLIENTS: Client[] = (personas as unknown as Persona[])
  .map((persona) => ({ persona, calls: all.filter((s) => s.persona === persona.id).sort((a, b) => a.level - b.level).map((s) => ({ id: s.id, title: s.title, stage: s.stage, level: s.level, goal: s.goal, opening: s.turns[0]!.client })) }))
  .sort((a, b) => a.persona.difficulty - b.persona.difficulty);
