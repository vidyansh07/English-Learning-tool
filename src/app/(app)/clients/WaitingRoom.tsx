"use client";
import Link from "next/link";
import { useMemo } from "react";
import { Animal } from "@/components/art/Animal";
import { bestChats, firstName, isWon, MOOD_INFO, type Best } from "@/components/games/client/logic";
import { Bar, Bubble, Chip, Icon, LinkButton, Skeleton } from "@/components/ui";
import { useReady, useStore } from "@/store/store";
import type { Client } from "./data";
import s from "./clients.module.css";

const GROUPS = [
  { title: "Happy to talk", line: "Good people with fair questions. Start here.", fits: (d: number) => d <= 3 },
  { title: "Hard to convince", line: "They test every number and every promise.", fits: (d: number) => d >= 4 },
];

export function WaitingRoom({ clients }: { clients: Client[] }) {
  const ready = useReady(), attempts = useStore((st) => st.attempts);
  const best = useMemo(() => bestChats({ attempts }), [attempts]);
  const calls = clients.flatMap((c) => c.calls), won = calls.filter((c) => isWon(best.get(c.id))).length;
  // One clear suggestion: the first client who still has a call to win.
  const next = clients.find((c) => c.calls.some((x) => !isWon(best.get(x.id))))?.persona.id;
  return (
    <div className="stack-l">
      {ready ? <div className={s.score}><strong>{won === 0 ? "No calls won yet" : won === calls.length ? "You won every call" : `${won} of ${calls.length} calls won`}</strong><Bar value={won} max={calls.length} colour="gum" label="Calls won" /></div> : <Skeleton h={52} />}
      {GROUPS.map((g) => {
        const list = clients.filter((c) => g.fits(c.persona.difficulty));
        return list.length > 0 && <section key={g.title} className="stack"><div><h2>{g.title}</h2><p className="muted">{g.line}</p></div><ul className={s.room}>{list.map((c) => <Waiting key={c.persona.id} client={c} best={ready ? best : null} suggested={ready && c.persona.id === next} />)}</ul></section>;
      })}
    </div>
  );
}

function Waiting({ client: { persona: p, calls }, best, suggested }: { client: Client; best: Map<string, Best> | null; suggested: boolean }) {
  const won = best ? calls.filter((c) => isWon(best.get(c.id))).length : 0;
  // They open with the next call you have not won.
  const next = (best && calls.find((c) => !isWon(best.get(c.id)))) ?? calls[0], name = firstName(p), mood = MOOD_INFO[p.mood];
  const done = calls.length > 0 && won === calls.length;
  return (
    <li className={s.client}>
      <Bubble tail="down" className={s.says}><p>{next?.opening ?? p.wants}</p></Bubble>
      <Link href={`/clients/${p.id}`} className={s.who}>
        <Animal name={p.animal} mood={done ? "happy" : "calm"} size={92} />
        <span className="grow"><strong>{p.name}</strong><span className="muted small">{p.role}, {p.business}</span></span>
        <Icon name="chevron" />
      </Link>
      <div className="between">
        <span className="row-wrap"><Chip colour={mood.colour}>{mood.label}</Chip>{won > 0 && <Chip colour="gum" icon="check">{won} of {calls.length} won</Chip>}</span>
        {next && <LinkButton size="small" colour={suggested ? "lagoon" : "quiet"} href={`/play/client-chat?id=${next.id}`}>Answer {name}</LinkButton>}
      </div>
    </li>
  );
}
