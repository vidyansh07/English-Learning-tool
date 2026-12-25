"use client";
/** The arcade: today's pick, something for the weak spot, then six stalls, each run by a coach. */
import { useMemo, useState } from "react";
import { Button, ChipButton, Empty, Notice, Skeleton } from "@/components/ui";
import { dayOf } from "@/engine/days";
import { GAMES, GROUPS } from "@/engine/games";
import { nextRank, overall } from "@/engine/rating";
import { useData, useNow, useReady } from "@/store/store";
import { Features } from "./Features";
import { FILTERS, filterFor, pickOfTheDay, records, type FilterId } from "./records";
import { RankCorner } from "./RankCorner";
import { Stall } from "./Stall";
import s from "./play.module.css";

export function Arcade() {
  const ready = useReady();
  return ready ? <Open /> : <div className={s.page} aria-busy="true"><h1>Play</h1><Skeleton h={48} /><Skeleton h={300} /><Skeleton h={420} /></div>;
}
function Open() {
  const data = useData(), day = dayOf(useNow()), record = useMemo(() => records(data), [data]), pick = pickOfTheDay(data, day, record);
  const [filter, setFilter] = useState<FilterId>(() => filterFor(data.settings.value)), { fits } = FILTERS.find((f) => f.id === filter)!;
  const rating = overall(data.ratings), next = nextRank(data.rank), open = Boolean(next && rating >= next.min);
  const stalls = GROUPS.map((g) => ({ ...g, games: GAMES.filter((x) => x.group === g.id && x.id !== "boss" && fits(x)) })).filter((g) => g.games.length);
  const shown = stalls.reduce((t, g) => t + g.games.length, 0), ranks = <RankCorner rating={rating} held={data.rank} wins={Object.keys(data.bosses).length} />;
  return (
    <div className={s.page}>
      <h1>Play</h1>
      <Features data={data} pick={pick} record={record(pick.id)} />
      {open && ranks}
      <section aria-labelledby="stalls" className={s.floor}>
        <div className={s.filters}>
          <h2 id="stalls" className="sr">All games</h2>
          <div className="row-wrap" role="group" aria-label="Show games">{FILTERS.map((f) => <ChipButton key={f.id} on={filter === f.id} onClick={() => setFilter(f.id)}>{f.label}</ChipButton>)}</div>
          <p className="small muted" role="status">{filter === "all" ? `${shown} games in six stalls` : `${shown} games fit`}</p>
        </div>
        {filter !== "all" && filter === filterFor(data.settings.value) && <Notice colour="reef" icon="info">Your settings say you cannot {data.settings.value.noAudio ? "speak or listen" : "speak"} right now, so those games are hidden.</Notice>}
        {stalls.map((g, i) => <Stall key={g.id} group={g} games={g.games} record={record} flip={i % 2 === 1} />)}
        {!shown && <Empty title="No game fits" action={<Button onClick={() => setFilter("all")}>Show all games</Button>} />}
      </section>
      {!open && ranks}
    </div>
  );
}
