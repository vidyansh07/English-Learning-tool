"use client";
import Link from "next/link";
import { useMemo } from "react";
import { Animal, type AnimalName } from "@/components/art/Animal";
import { CoachSays } from "@/components/art/CoachSays";
import { GumBranch } from "@/components/art/Scene";
import { bestChats, bestLive, EFFORT, firstName, isWon, MOOD_INFO, stageName, starsFor } from "@/components/games/client/logic";
import { Bubble, Chip, Icon, LinkButton, Skeleton, Stars, tone } from "@/components/ui";
import { useReady, useStore } from "@/store/store";
import type { Client } from "../data";
import s from "../clients.module.css";

export function ClientPage({ client: { persona: p, calls }, next }: { client: Client; next: { id: string; name: string; animal: AnimalName } }) {
  const ready = useReady(), attempts = useStore((st) => st.attempts), talks = useStore((st) => st.talks);
  const best = useMemo(() => bestChats({ attempts }), [attempts]), live = useMemo(() => bestLive({ talks }, p), [talks, p]);
  const name = firstName(p), mood = MOOD_INFO[p.mood];
  const first = calls.find((c) => !isWon(best.get(c.id))) ?? calls[0];
  const wonAll = ready && calls.length > 0 && calls.every((c) => isWon(best.get(c.id)));
  return (
    <div className="stack-l">
      <header className={s.hero}>
        <Link href="/clients" className={s.back}><Icon name="back" size={18} />The waiting room</Link>
        <div className={s.perch}><Animal name={p.animal} mood={wonAll ? "happy" : "calm"} size={168} title={p.name} /><GumBranch className={s.branch} /></div>
        <div className={s.intro}>
          {first && <Bubble className={s.quote}><p>{first.opening}</p></Bubble>}
          <h1>{p.name}</h1>
          <p>{p.role}, {p.business}</p>
          <div className="row-wrap"><Chip colour={mood.colour}>{mood.label}</Chip><Chip>{EFFORT[p.difficulty]}</Chip><Chip icon="user">Invented for practice</Chip></div>
        </div>
      </header>

      <section className="stack">
        <h2>How {name} talks</h2>
        <p className={s.style}>{p.style}</p>
        <div className={s.pair}>
          <div style={tone("gum")}><h3>Wants</h3><p>{p.wants}</p></div>
          <div style={tone("wattle")}><h3>Worries about</h3><p>{p.worries}</p></div>
        </div>
        <CoachSays coach="kooka" mood="happy"><strong>How to win {name}</strong><p>{mood.tip}</p></CoachSays>
      </section>

      <section className="stack">
        <h2>Calls with {name}</h2>
        {calls.length === 0 && <p className="muted">There is no scripted call with {name} yet. Try a live one.</p>}
        <ul className={s.calls}>{calls.map((c) => {
          const b = best.get(c.id);
          return <li key={c.id}>
            <div className="between"><h3>{c.title}</h3>{ready ? b && <span className={s.result}><Stars n={starsFor(b.trust)} size={18} /><span className="muted small num">Trust {b.trust}</span></span> : <span style={{ width: 70 }}><Skeleton h={24} /></span>}</div>
            <p>{c.goal}</p>
            <p className="muted small">{stageName(c.stage)}. {EFFORT[c.level]}.</p>
            <div className="row-wrap"><LinkButton size="small" icon="chat" colour={ready && isWon(b) ? "quiet" : "lagoon"} href={`/play/client-chat?id=${c.id}`}>{ready && b ? "Play again" : "Choose replies"}</LinkButton><LinkButton size="small" colour="plain" icon="mic" href={`/play/role-play?persona=${p.id}&id=${c.id}`}>Speak live</LinkButton></div>
          </li>;
        })}</ul>
      </section>

      <section className={s.live}>
        <div className="grow"><h2>Call {name} with no script</h2><p>An AI plays {name}. You say anything, by voice or typing, and get a scorecard at the end. This needs the AI connection.</p>{ready && live.calls > 0 && <p className="num"><strong>{live.calls === 1 ? "1 live call" : `${live.calls} live calls`}. Best score: {live.best}.</strong></p>}</div>
        <LinkButton colour="jacaranda" icon="mic" href={`/play/role-play?persona=${p.id}`}>Start a live call</LinkButton>
      </section>

      <Link href={`/clients/${next.id}`} className={s.next}><Animal name={next.animal} size={60} /><span className="grow"><span className="muted small">Next in the waiting room</span><strong>{next.name}</strong></span><Icon name="chevron" /></Link>
    </div>
  );
}
