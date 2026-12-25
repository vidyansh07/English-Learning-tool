"use client";
import { Animal, type AnimalName } from "@/components/art/Animal";
import { Bubble, LinkButton } from "@/components/ui";
import type { AiStatus } from "@/lib/ai-types";
import s from "./live.module.css";

/** Shown when live calls cannot run. The free scripted calls always can. */
export function NoAi({ status, animal, name }: { status: AiStatus | null; animal: AnimalName; name: string }) {
  const locked = Boolean(status?.configured && !status.access);
  return (
    <div className={s.noAi}>
      <Animal name={animal} mood="thinking" size={132} title={name} />
      <Bubble tail="none" className="stack-s"><h2>{locked ? "Live calls are locked on this device" : "Live calls need the AI connection"}</h2>
        <p>{locked ? (status?.message ?? "Open Settings to unlock AI on this device.") : `With it, ${name} hears your own words and answers them. A free Groq key is enough, and Settings shows you each step.`}</p></Bubble>
      <LinkButton href="/settings#ai" size="big" wide>{locked ? "Unlock AI in Settings" : "Connect AI in Settings"}</LinkButton>
      <div className="stack-s center"><p>No AI today? Client Chat has the same clients. It is free and works offline.</p><LinkButton href="/play/client-chat" colour="gum" icon="chat" wide>Play Client Chat</LinkButton></div>
    </div>
  );
}
