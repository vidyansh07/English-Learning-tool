"use client";
/** Doors to the notebook, the badges and the league, each with its latest news. */
import Link from "next/link";
import { useMemo } from "react";
import { Animal, type AnimalName } from "@/components/art/Animal";
import { Icon, tone } from "@/components/ui";
import { BADGES, league, TIERS } from "@/engine/rewards";
import type { State } from "@/store/state";
import { ordinal, plural } from "./numbers";
import s from "./progress.module.css";

export function More({ data, now }: { data: State; now: number }) {
  const l = useMemo(() => league(data, now), [data, now]), last = data.mistakes.at(-1), won = BADGES.filter((b) => b.id in data.badges), newest = [...won].sort((a, b) => data.badges[b.id]! - data.badges[a.id]!).slice(0, 3);
  return (
    <nav className={s.more} aria-label="More progress">
      <Link href="/progress/mistakes" className={s.note} style={tone("bottlebrush")}><strong>Mistakes notebook</strong><span>{last ? <>{plural(data.mistakes.length, "mistake")} waiting. The last one: <q>{last.right.split(" → ").at(-1)}</q></> : "Empty. Misses land here so you can fix them."}</span><Icon name="pen" size={40} /></Link>
      <Link href="/progress/badges" className={s.note} style={tone("wattle")}><strong>{plural(won.length, "badge")} of {BADGES.length}</strong><span>{newest[0] ? `Newest: ${newest[0].title}` : "The first one takes three minutes."}</span><span className={s.medals} aria-hidden>{newest.map((b) => <i key={b.id}><Icon name={b.icon} size={22} /></i>)}</span></Link>
      <Link href="/progress/league" className={s.note} style={tone("reef")}><strong>{ordinal(l.place)} in the {TIERS[l.tier]} league</strong><span>{plural(l.daysLeft, "day")} left this week</span><span className={s.pack} aria-hidden>{l.rows.slice(0, 3).map((r) => <Animal key={r.id} name={r.animal as AnimalName} size={46} mood={r.you ? "happy" : "calm"} />)}</span></Link>
    </nav>
  );
}
