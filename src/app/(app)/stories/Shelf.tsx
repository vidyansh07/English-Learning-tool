"use client";
/** The story list: today's story first, then every story with its opening line. */
import Link from "next/link";
import { useMemo, useState } from "react";
import { Animal } from "@/components/art/Animal";
import { DOMAIN_INFO, levelName, storyDone, storyOfDay } from "@/components/games/memory/stories";
import { ChipButton, Icon, LinkButton, Skeleton, tone } from "@/components/ui";
import { DOMAINS, type Domain, type Stage } from "@/content/schema";
import { dayOf } from "@/engine/days";
import { snapshot, useData, useReady, useStore } from "@/store/store";
import s from "./stories.module.css";

export interface ShelfStory { id: string; title: string; domain: Domain; stage: Stage; level: number; about: string; first: string }

export function Shelf({ list }: { list: ShelfStory[] }) {
  const ready = useReady(), data = useData();
  const [domain, setDomain] = useState<Domain | "all" | "new">("all");
  const today = useMemo(() => (ready ? storyOfDay(list, snapshot(useStore.getState()), dayOf(Date.now())) : undefined), [ready, list]);
  const done = useMemo(() => new Map(list.map((x) => [x.id, storyDone(data, x)])), [list, data]);
  const shown = list.filter((x) => domain === "all" || (domain === "new" ? done.get(x.id) === null : x.domain === domain));
  const told = [...done.values()].filter((x) => x !== null).length;
  return (
    <div className="stack-l">
      {today ? (
        <article className={s.today} style={tone(DOMAIN_INFO[today.domain].colour)}>
          <span className={s.todayArt}><Animal name="kookaburra" mood="happy" size={150} /></span>
          <p className={s.todayTag}>Story for today</p>
          <h2><Link href={`/stories/${today.id}`}>{today.title}</Link></h2>
          <p className={s.todayLine}>{today.first}</p>
          <div className="row-wrap"><LinkButton href={`/play/story-retell?id=${today.id}`} icon="play">Hear it and retell it</LinkButton><LinkButton href={`/stories/${today.id}`} colour="plain">Just read</LinkButton></div>
        </article>
      ) : <Skeleton h={230} />}
      <section className="stack">
        <div className="between"><h2>All stories</h2>{ready && <span className="muted num">{told ? `${told} of ${list.length} told` : `${list.length} to choose from`}</span>}</div>
        <div className={s.filters} role="group" aria-label="Filter stories">
          <ChipButton on={domain === "all"} onClick={() => setDomain("all")}>All</ChipButton>
          <ChipButton on={domain === "new"} onClick={() => setDomain("new")}>New to me</ChipButton>
          {DOMAINS.map((d) => <ChipButton key={d} on={domain === d} onClick={() => setDomain(d)}>{DOMAIN_INFO[d].name}</ChipButton>)}
        </div>
        <ul className={s.list}>
          {shown.map((x) => { const best = ready ? done.get(x.id) ?? null : null; return (
            <li key={x.id} style={tone(DOMAIN_INFO[x.domain].colour)}>
              <Link href={`/stories/${x.id}`} className={s.item}>
                <span className={s.spine} aria-hidden="true">{best !== null ? <Icon name="check" size={20} /> : <Icon name="book" size={20} />}</span>
                <span className="grow">
                  <strong className={s.title}>{x.title}</strong>
                  <span className={s.first}>{x.first}</span>
                  <span className={s.meta}><span>{DOMAIN_INFO[x.domain].name}</span><span>{levelName(x.level)}</span><span>{x.about}</span>{best !== null && <span className={s.told}>{best > 0 ? `Told, best score ${best}` : "Read, not told yet"}</span>}</span>
                </span>
              </Link>
            </li>); })}
        </ul>
        {shown.length === 0 && <p className="muted">You have told every story here. Pick one again and beat your score.</p>}
      </section>
    </div>
  );
}
