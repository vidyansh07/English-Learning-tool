"use client";
/** Three small dares a day. The ring fills by itself; the XP is yours when you take it. */
import Link from "next/link";
import { useState } from "react";
import { Button, Card, Icon } from "@/components/ui";
import type { Day } from "@/engine/days";
import { questsFor } from "@/engine/rewards";
import { buzz, playSound } from "@/lib/sfx";
import type { State } from "@/store/state";
import { useStore } from "@/store/store";
import { fromToday } from "./day";
import s from "./home.module.css";

export function Quests({ data, day }: { data: State; day: Day }) {
  const claim = useStore((st) => st.claimQuest), [said, setSaid] = useState("");
  const list = questsFor(day, data.settings.value.noMic).map((q) => {
    const value = Math.min(q.goal, Math.max(0, Math.floor(q.value(data, day)))), key = `${day}:${q.id}`;
    return { ...q, key, value, state: key in data.quests ? "claimed" : value >= q.goal ? "ready" : "open" };
  });
  const take = (key: string, xp: number) => { claim(key, xp); playSound("combo"); buzz(); setSaid(`${xp} XP added`); };
  return (
    <Card className={s.questCard}>
      <h2 style={{ marginBottom: 6 }}>{list.every((q) => q.state === "claimed") ? "All three quests done" : "Three quests"}</h2>
      <ul className={s.quests}>
        {list.map((q) => (
          <li key={q.id} className={s.quest}>
            <span className={s.ring} data-state={q.state} style={{ "--p": `${(q.value / q.goal) * 100}%` } as React.CSSProperties} aria-hidden>{q.state === "open" ? <Icon name={ICON[q.id] ?? "target"} size={20} /> : <Icon name={q.state === "ready" ? "gem" : "check"} size={24} />}</span>
            <span className={s.questText}>{q.state === "open" ? <Link href={fromToday(q.href)}>{q.title}</Link> : <strong style={{ fontWeight: 600 }} className={q.state === "claimed" ? "muted" : ""}>{q.title}</strong>}<span className="small muted num">{q.state === "claimed" ? `${q.xp} XP taken` : `${q.value} of ${q.goal}`}</span></span>
            {q.state === "ready" ? <Button size="small" colour="wattle" onClick={() => take(q.key, q.xp)}>Take {q.xp} XP</Button> : q.state === "open" ? <span className={s.xp}>{q.xp} XP</span> : null}
          </li>
        ))}
      </ul>
      <p className="sr" role="status">{said}</p>
    </Card>
  );
}
const ICON: Record<string, string> = { right15: "check", lesson1: "map", review10: "refresh", min10: "clock", talk1: "mic", talk60: "mic", talk70: "star", combo8: "bolt", games3: "grid", xp250: "gem", articles10: "pen" };
