"use client";
/** The lines of a call: what the client says, what you say, and a quiet note from the coach. */
import type { ReactNode, Ref } from "react";
import { Bubble, SayButton } from "@/components/ui";
import type { Persona } from "@/content/schema";
import s from "./client.module.css";

export function ClientLine({ persona, text, latest, ref }: { persona: Persona; text: string; /** Shows the listen button. */ latest?: boolean; ref?: Ref<HTMLDivElement> }) {
  return <div ref={ref} className={s.from}><Bubble className={s.client}><span className="sr">{persona.name} says: </span><p>{text}</p></Bubble>{latest && <SayButton text={text} slow label="Hear it again" />}</div>;
}
export function YourLine({ text, note, ref }: { text: string; /** e.g. "Written" */ note?: string; ref?: Ref<HTMLDivElement> }) {
  return <div ref={ref} className={s.mine}><Bubble tail="right" className={s.you}><span className="sr">You say: </span><p>{text}</p></Bubble>{note && <span className="muted small">{note}</span>}</div>;
}
export function TypingDots({ name }: { name: string }) {
  return <div className={s.from} role="status"><Bubble className={s.client}><span className={s.dots} aria-hidden="true"><i /><i /><i /></span><span className="sr">{name} is thinking</span></Bubble></div>;
}
export function BestLine({ text, title = "A stronger reply", children }: { text: string; title?: string; children?: ReactNode }) {
  return <div className={s.best}><div className="between"><strong>{title}</strong><SayButton text={text} slow /></div><p>{text}</p>{children}</div>;
}
