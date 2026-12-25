"use client";
import { useEffect } from "react";
import { Animal } from "@/components/art/Animal";
import { Celebrate } from "@/components/art/Celebrate";
import { Bubble, Button, Card, Icon, LinkButton } from "@/components/ui";
import type { Persona } from "@/content/schema";
import { RANKS } from "@/engine/rating";
import { fixHref } from "@/engine/stuck";
import type { Exercise } from "@/engine/types";
import { playSound } from "@/lib/sfx";
import { NewBadges } from "../NewBadges";
import { Settle } from "../parts";
import { Facts, minutes, MissList, worstTag } from "../Summary";
import { LINES } from "./lines";
import s from "./boss.module.css";

export interface BossEnding { won: boolean; trust: number; goal: number; hearts: number; score: number; xp: number; bestCombo: number; ms: number; missed: Exercise[] }
interface Props { client: Persona; ending: BossEnding; rank?: number; exitHref: string; onAgain: () => void; /** Inside a lesson, after a win. */ onContinue?: () => void; canRepeat: boolean }

export function BossEnd({ client, ending: e, rank, exitHref, onAgain, onContinue, canRepeat }: Props) {
  useEffect(() => { playSound(e.won ? "win" : "lose"); window.scrollTo({ top: 0 }); }, [e.won]);
  const first = client.name.split(" ")[0], left = e.goal - e.trust, weak = e.won ? null : worstTag(e.missed);
  return (
    <Settle><div className={s.end}>
      {e.won && <Celebrate />}
      <div className={s.stage} style={e.won ? { background: "var(--gum-tint)" } : undefined}><Animal name={client.animal} mood={e.won ? "wow" : "thinking"} size={150} /><div className={s.desk} style={e.won ? { background: "var(--gum)" } : undefined} /></div>
      <Bubble tail="none"><p style={{ fontSize: "1.12rem", fontWeight: 600 }}>{LINES[client.mood][e.won ? "win" : "lose"]}</p></Bubble>
      <div><h1 style={{ fontSize: "1.9rem" }}>{e.won ? `You won ${first} over` : left <= 3 ? `So close with ${first}` : `${first} is not ready yet`}</h1><p className="muted" style={{ marginTop: 4 }}>{e.won ? (e.hearts === 3 ? "Without losing a single heart." : "A tough client, and you stayed clear.") : `You were ${left} right ${left === 1 ? "answer" : "answers"} away. Your rating and rank are the same as before.`}</p></div>
      {e.won && rank && <div className={s.medal}><Icon name="medal" size={56} /><div><h2>You are a {RANKS[rank]!.name} now</h2><p>{RANKS[rank]!.line}</p></div></div>}
      <Card><Facts pairs items={[{ icon: "check", colour: "gum", value: `${e.trust} of ${e.goal}`, label: "trust" }, { icon: "gem", colour: "lagoon", value: `+${e.xp + (e.won ? 50 : 0)}`, label: "XP" }, { icon: "bolt", colour: "wattle", value: String(e.bestCombo), label: "in a row" }, { icon: "clock", colour: "reef", value: minutes(e.ms), label: "" }]} /></Card>
      <NewBadges />
      <MissList missed={e.missed} />
      <div className={s.buttons}>
        {onContinue ? <Button size="big" wide onClick={onContinue}>Continue</Button> : (canRepeat || !e.won) && <Button size="big" wide icon="refresh" onClick={onAgain}>{e.won ? "Play again" : "Try again"}</Button>}
        {weak && <LinkButton href={fixHref(weak.tag)} colour="quiet" icon="target" wide>Practise only {weak.label}</LinkButton>}
        {!onContinue && <LinkButton href={exitHref} colour="quiet" wide>Done</LinkButton>}
      </div>
    </div></Settle>
  );
}
