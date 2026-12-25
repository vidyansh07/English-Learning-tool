"use client";
/** Small pieces that all speaking games share. */
import type { ReactNode } from "react";
import { CoachSays } from "@/components/art/CoachSays";
import type { Mood } from "@/components/art/Animal";
import type { CoachId } from "@/engine/coaches";
import { Button, Empty, Icon, Notice, Skeleton } from "@/components/ui";
import s from "./speaking.module.css";

/** The topic in a coach's bubble, with a first line to get going. */
export function TopicBubble({ coach, text, start, mood, size = 72, children }: { coach: CoachId; text: string; start?: string; mood?: Mood; size?: number; children?: ReactNode }) {
  return <CoachSays coach={coach} mood={mood} size={size}><p className={s.topic}>{text}</p>{start && <p className={s.start}><span className="muted">You could start with: </span>&ldquo;{start}&rdquo;</p>}{children}</CoachSays>;
}
export function PackProblem({ retry }: { retry: () => void }) {
  return <Empty title="This round did not load" action={<Button onClick={retry} icon="refresh">Try again</Button>}>Check your connection. Once a game has loaded, it also works offline.</Empty>;
}
export const Loading = () => <div className="stack" role="status" aria-label="Loading"><Skeleton h={120} /><Skeleton h={220} /><Skeleton h={60} /></div>;
export function TooShort({ show, children }: { show: boolean; /** What happened, when the game knows more than "too short". */ children?: ReactNode }) {
  return <div aria-live="polite">{show && <Notice colour="wattle" icon="bulb">{children ?? "That was too short to score. Give me two full sentences, then I can help."}</Notice>}</div>;
}
/** A line of text with a check or a cross. The state is also in words for screen readers. */
export function Mark({ ok, children }: { ok: boolean; children: ReactNode }) {
  return <div className={s.mark}><span className={ok ? s.markOk : s.markNo}><Icon name={ok ? "check" : "x"} size={18} /></span><span>{children}<span className="sr">{ok ? ": yes" : ": not yet"}</span></span></div>;
}
/** Shows a pack example with its key word in bold. */
export function Example({ text }: { text: string }) {
  return <>{text.split("**").map((t, i) => (i % 2 ? <strong key={i}>{t}</strong> : t))}</>;
}
