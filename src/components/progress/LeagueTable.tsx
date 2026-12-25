"use client";
/** This week's race. The rivals are practice bots, and the page says so first. */
import { useMemo } from "react";
import { Animal, type AnimalName } from "@/components/art/Animal";
import { Icon, LinkButton, PageHead, Skeleton } from "@/components/ui";
import { league, TIERS } from "@/engine/rewards";
import { useData, useNow, useReady } from "@/store/store";
import { count, ordinal, plural } from "./numbers";
import s from "./league.module.css";

export function LeagueTable() {
  return useReady() ? <Table /> : <div className="stack" aria-busy="true"><Skeleton h={100} /><Skeleton h={90} /><Skeleton h={620} /></div>;
}
function Table() {
  const data = useData(), now = useNow(), l = useMemo(() => league(data, now), [data, now]), me = l.rows[l.place - 1]!, up = l.tier < TIERS.length - 1, down = l.tier > 0;
  const zone = (place: number) => (up && place <= 3 ? "up" : down && place >= 9 ? "down" : undefined), third = l.rows[2]!, eighth = l.rows[7]!;
  const line = !me.xp ? "Earn your first XP this week to join the race." : zone(l.place) === "up" ? `Stay in the top three and you move up to the ${TIERS[l.tier + 1]} league on Monday.` : zone(l.place) === "down" ? `${count(eighth.xp - me.xp + 1)} XP more keeps you in the ${TIERS[l.tier]} league.` : up ? `${count(third.xp - me.xp + 1)} XP more puts you in the top three.` : l.place === 1 ? "Top of the top league. Nice view from up here." : `${count(l.rows[l.place - 2]!.xp - me.xp + 1)} XP more and you pass ${l.rows[l.place - 2]!.name}.`;
  return (
    <div className={s.page}>
      <PageHead title={`${TIERS[l.tier]} league`} back={{ href: "/progress", label: "Progress" }}>Your rivals are practice bots, not real people. Their speed follows your own last weeks, so the race stays close.</PageHead>
      <ol className={s.tiers} aria-label="Leagues">{TIERS.map((t, i) => <li key={t} data-at={i === l.tier ? "here" : i < l.tier ? "past" : undefined} aria-current={i === l.tier ? "step" : undefined}><span aria-hidden />{t}</li>)}</ol>
      <div className={s.now}><div><h2>You are {ordinal(l.place)}, with {plural(l.daysLeft, "day")} left</h2><p>{line}</p>{l.last && <p className="small muted">Last week you came {ordinal(l.last.place)}{l.last.change > 0 ? " and moved up." : l.last.change < 0 ? " and moved down." : "."}</p>}</div><LinkButton href="/play" icon="bolt" colour="wattle">Earn XP</LinkButton></div>
      <ol className={s.table}>
        {l.rows.map((r, i) => {
          const place = i + 1, z = zone(place);
          return (
            <li key={r.id} data-you={r.you || undefined} data-zone={z}>
              {up && place === 4 && <Line kind="up">The top three move up</Line>}
              {down && place === 9 && <Line kind="down">The last two move down</Line>}
              <div className={s.row}><span className={s.place}><span className="sr">Place </span>{place}</span><Animal name={r.animal as AnimalName} mood={r.you ? "happy" : "calm"} size={48} /><span className={s.who}><strong>{r.name}{r.you && r.name !== "You" ? " (you)" : ""}</strong>{!r.you && <span className="small muted">bot, {r.animal}</span>}</span><span className={s.xp}>{count(r.xp)} XP</span></div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
const Line = ({ kind, children }: { kind: "up" | "down"; children: string }) => <p className={s.line} data-kind={kind}><Icon name="down" size={18} style={{ transform: kind === "up" ? "rotate(180deg)" : undefined }} />{children}</p>;
