"use client";
import type { ReactNode } from "react";
import { COACHES, type CoachId } from "@/engine/coaches";
import { Bubble } from "@/components/ui";
import { Animal, type AnimalName, type Mood } from "./Animal";

export const coachAnimal = (id: CoachId) => COACHES[id].animal.toLowerCase() as AnimalName;
/** A coach beside a speech bubble: the main way the app talks to the learner. */
export function CoachSays({ coach, mood = "calm", size = 84, children }: { coach: CoachId; mood?: Mood; size?: number; children: ReactNode }) {
  return <div style={{ display: "flex", alignItems: "flex-start", gap: 18 }}><Animal name={coachAnimal(coach)} mood={mood} size={size} title={COACHES[coach].name} /><Bubble className="grow">{children}</Bubble></div>;
}
