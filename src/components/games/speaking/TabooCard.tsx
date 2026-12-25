"use client";
import { Icon } from "@/components/ui";
import type { JargonEntry } from "@/content/schema";
import { termNames } from "./tools";
import s from "./speaking.module.css";

/** The card in the hand: the term on top, the words you may not say below. */
export function TabooCard({ entry, compact, broken, last }: { entry: JargonEntry; compact?: boolean; /** The banned word that was said. */ broken?: string | null; /** No more cards under this one. */ last?: boolean }) {
  const [short, long] = termNames(entry.term);
  return (
    <div className={`${s.deck} ${last ? s.deckLast : ""}`}>
      <div className={s.taboo} key={entry.id}>
        <h2 className={s.term}>{short}{long && <small>{long}</small>}</h2>
        <ul className={`${s.bans} ${compact ? s.bansCompact : ""}`} aria-label="Banned words">
          {entry.taboo.map((t) => <li key={t} className={`${s.ban} ${broken === t ? s.banHit : ""}`}><Icon name="x" size={compact ? 18 : 22} />{t}</li>)}
        </ul>
      </div>
    </div>
  );
}
export type DotState = "clear" | "close" | "thin" | "banned" | "now" | "next";
const DOT: Record<DotState, string> = { clear: "clear", close: "nearly there", thin: "too thin", banned: "banned word", now: "now", next: "to come" };
export function Dots({ states }: { states: DotState[] }) {
  return <ol className={s.dots} aria-label="Rounds">{states.map((v, i) => <li key={i} className={s.dot} data-v={v}><span className="sr">Round {i + 1}: {DOT[v]}</span></li>)}</ol>;
}
