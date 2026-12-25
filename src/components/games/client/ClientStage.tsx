"use client";
/** The client at the top of a call. Their face, and the colour of the room, change with their trust. */
import type { ReactNode } from "react";
import { Animal, type Mood } from "@/components/art/Animal";
import { Bar, tone } from "@/components/ui";
import type { Persona } from "@/content/schema";
import { trustColour, trustWord } from "./logic";
import s from "./client.module.css";

export function ClientStage({ persona, trust, change, changeKey, mood, children }: { persona: Persona; trust: number; /** The last step, shown as +12 or −6. */ change?: number; /** Changes with every step, so the number animates again. */ changeKey?: number; mood: Mood; children?: ReactNode }) {
  const colour = trustColour(trust), step = change === undefined ? 0 : Math.round(change);
  return (
    <div className={s.stage} style={tone(colour)}>
      <span key={`${changeKey}`} className={`${s.face} ${step < 0 ? s.faceDown : step > 0 ? s.faceUp : ""}`}><Animal name={persona.animal} mood={mood} size={76} /></span>
      <div className="grow">
        <div className="between"><strong className={s.stageName}>{persona.name}</strong>{children}</div>
        <div className={s.trust}><Bar value={trust} max={100} colour={colour} label={`${persona.name}'s trust`} /><span className="num">{trust}</span>{step !== 0 && <span key={changeKey} className={s.step} style={tone(step > 0 ? "gum" : "bottlebrush")}>{step > 0 ? `+${step}` : `−${-step}`}</span>}</div>
        <span className={s.trustWord}>{trustWord(trust)}</span>
      </div>
    </div>
  );
}
