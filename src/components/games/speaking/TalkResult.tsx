"use client";
/** The end of every game in which you speak: what happened, the score with the main advice, then the buttons and the details. */
import { useEffect, useLayoutEffect, type ReactNode } from "react";
import { Animal, type AnimalName, type Mood } from "@/components/art/Animal";
import { coachAnimal } from "@/components/art/CoachSays";
import { Bubble } from "@/components/ui";
import { holdBadges, NewBadges } from "@/components/exercise/NewBadges";
import { Scorecard, type ScorecardProps } from "@/components/talk/Scorecard";
import { COACHES, type CoachId } from "@/engine/coaches";
import { playSound } from "@/lib/sfx";
import { ResultButtons } from "../GameFrame";
import s from "./speaking.module.css";

export interface TalkResultProps extends Omit<ScorecardProps, "badges" | "actions"> {
  /** Who gives the result: a coach, or the client who listened. */
  coach: CoachId; client?: { animal: AnimalName; name: string }; mood?: Mood;
  title: ReactNode; line?: ReactNode; sound?: "win" | "lose" | null;
  onAgain?: () => void; onContinue?: () => void; exitHref: string;
  /** Another button, such as "Same topic again". */
  more?: ReactNode;
  /** Between the headline and the score. */
  children?: ReactNode;
  /** After the scorecard: example sentences and extras. */
  below?: ReactNode;
}
export function TalkResult({ coach, client, mood = "happy", title, line, sound = null, onAgain, onContinue, exitHref, more, children, below, ...card }: TalkResultProps) {
  useEffect(() => { if (sound) playSound(sound); }, [sound]);
  useLayoutEffect(holdBadges, []); // before the first paint, so a new badge is part of the result
  return (
    <div className={s.more}>
      <div className={s.said}><Animal name={client?.animal ?? coachAnimal(coach)} mood={mood} size={84} title={client?.name ?? COACHES[coach].name} /><Bubble className="grow"><h2 role="status">{title}</h2>{line && <p className="muted" style={{ marginTop: 4 }}>{line}</p>}</Bubble></div>
      {children}
      <Scorecard {...card} badges={<NewBadges />} actions={<ResultButtons exitHref={exitHref} onAgain={onAgain} onContinue={onContinue}>{more}</ResultButtons>} />
      {below}
    </div>
  );
}
