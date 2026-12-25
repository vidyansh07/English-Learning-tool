"use client";
/**
 * Badges won in the middle of a round wait for the end. A pop-up over the answer would hide
 * the reason, which is the part that teaches.
 */
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui";
import type { Badge } from "@/engine/rewards";
import { useStore } from "@/store/store";
import s from "./session.module.css";

let held: Badge[] = [];
/** Call right after saving an answer. */
export function holdBadges(): void { const { fresh, clearFresh } = useStore.getState(); if (fresh.length) { held.push(...fresh); clearFresh(); } }
/** The learner left before the end screen: show the badges in the normal way. */
export function releaseBadges(): void { if (held.length) { const list = held; held = []; useStore.setState((st) => ({ fresh: [...st.fresh, ...list] })); } }

export function NewBadges() {
  const [list, setList] = useState<Badge[]>([]);
  useEffect(() => { holdBadges(); if (held.length) { setList(held); held = []; } }, []);
  if (!list.length) return null;
  return <div className={s.badges}><h3>{list.length === 1 ? "New badge" : `${list.length} new badges`}</h3>{list.slice(-3).map((b) => <div key={b.id} className={s.badgeRow}><span className={s.badgeIcon}><Icon name={b.icon} size={26} /></span><p><strong>{b.title}</strong><br /><span className="small">{b.how}</span></p></div>)}{list.length > 3 && <p className="small">The others are on your progress page.</p>}</div>;
}
