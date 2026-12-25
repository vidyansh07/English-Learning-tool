"use client";
/** The learner's scorecard, written as a report: every heading says what the numbers mean. */
import Link from "next/link";
import { useMemo } from "react";
import { Trend } from "@/app/(app)/talk/Trend";
import { Animal } from "@/components/art/Animal";
import { Bubble, Card, Icon, LinkButton, Skeleton } from "@/components/ui";
import { dayOf, streak } from "@/engine/days";
import { nextRank, overall } from "@/engine/rating";
import { activeDays } from "@/store/state";
import { useData, useNow, useReady } from "@/store/store";
import { Columns, LineChart } from "./Chart";
import { dateName, daysBack, ratingLine, startRating, week } from "./facts";
import { Head } from "./Head";
import { HeatStrip } from "./HeatStrip";
import { MemoryGarden } from "./MemoryGarden";
import { More } from "./More";
import { count, plural } from "./numbers";
import { RankHero } from "./RankHero";
import { skillRows, Skills } from "./Skills";
import { Stuck } from "./Stuck";
import { WeekTable } from "./WeekTable";
import s from "./progress.module.css";

export function Scorecard() {
  return useReady() ? <Ready /> : <div className={s.page} aria-busy="true"><h1 className="sr">Progress</h1><Skeleton h={420} /><Skeleton h={360} /><Skeleton h={300} /></div>;
}
function Ready() {
  const data = useData(), now = useNow(), today = dayOf(now), rating = overall(data.ratings), goal = data.settings.value.dailyMinutes, run = streak(activeDays(data), today), active = activeDays(data).length;
  const { days, line, mine, before } = useMemo(() => ({ days: daysBack(data, today, 14), line: ratingLine(data, today), mine: week(data, today), before: week(data, today, 1) }), [data, today]);
  const next = nextRank(data.rank), last = line.at(-1)?.rating ?? rating, change = last - (line[0]?.rating ?? last), since = line[0]?.start ? "Since your start." : "In the last 30 days.", onGoal = days.filter((d) => d.minutes >= goal).length, spent = days.reduce((t, d) => t + d.minutes, 0);
  const moved = line.length > 2 || change !== 0;
  const rows = useMemo(() => skillRows(data, now), [data, now]);
  return (
    <div className={s.page}>
      <h1 className="sr">Progress</h1>
      <RankHero rating={rating} held={data.rank} start={startRating(data)} train={rows.next} />
      {!active ? <Blank /> : <>
        <div className={s.lead}><Stuck data={data} now={now} /><Skills {...rows} /></div>
        <More data={data} now={now} />
        <div className={s.pair}>
          <Card><WeekTable mine={mine} before={before} /></Card>
          <Card>
            <Head title={change > 0 ? `Your rating went up ${plural(change, "point")}` : change < 0 ? `Your rating is down ${plural(-change, "point")}` : moved ? "Your rating is steady" : `Your rating starts at ${count(last)}`}>{!moved ? "Your first round moves it. From then on you see a line here." : change < 0 ? `${since} It falls when you miss questions at your own level. Fix one point where you get stuck, and it climbs again.` : `${since} It is the average of all eight skills, at the end of each day.`}</Head>
            {moved && <LineChart points={line.map((p) => ({ name: p.start ? `Your start, ${dateName(p.day)}` : dateName(p.day), value: p.rating }))} unit="rating" label={`Rating from ${count(line[0]!.rating)} to ${count(last)}`} mark={next && next.min > last && next.min - last < 150 ? { value: next.min, label: `${next.name} opens` } : undefined} first={line[0]!.start ? "Your start" : dateName(line[0]!.day)} last="Today" />}
          </Card>
          <Card>
            <Head title={spent ? `${plural(spent, "minute")} in the last two weeks` : "No practice in the last two weeks"}>{onGoal ? `You reached your ${goal}-minute goal on ${plural(onGoal, "day")}.` : `Your daily goal is ${goal} minutes. Even five on a busy day count.`}</Head>
            <Columns points={days.map((d) => ({ name: dateName(d.day), value: d.minutes }))} unit="minutes" label={`Practice minutes per day for 14 days. ${spent} in total`} mark={{ value: goal, label: "Daily goal" }} first={dateName(days[0]!.day)} last="Today" />
          </Card>
          <Card>
            <Head title={run.current > 1 ? `${run.current} days in a row` : `You practised on ${plural(active, "day")}`}>{run.best > run.current ? `Your best streak is ${plural(run.best, "day")}.` : run.current > 1 ? "Your best streak so far." : "Two days in a row start a streak."}</Head>
            <HeatStrip data={data} today={today} goal={goal} />
          </Card>
        </div>
        <MemoryGarden data={data} now={now} />
        <section aria-labelledby="talks">
          <div className={s.sectionHead}><h2 id="talks">{data.talks.length > 2 ? "How you sound over your last talks" : "How you sound"}</h2>{data.talks.length > 2 && <Link href="/talk">Talk again</Link>}</div>
          {data.talks.length > 2 ? <div className={s.trio}><Trend talks={data.talks} now={now} /></div> : <Card className="stack"><p>{data.talks.length ? `You have finished ${plural(data.talks.length, "talk")}.` : "You have not finished a talk yet."} After three talks you see your score, your speed and your fillers here.</p><div><LinkButton href="/talk" icon="mic">Talk for one minute</LinkButton></div></Card>}
          <p className="small muted" style={{ marginTop: 10 }}>These scores are estimates from speech turned into text. They show your direction, not an official level.</p>
        </section>
      </>}
      {!active && <More data={data} now={now} />}
    </div>
  );
}

function Blank() {
  return (
    <div className={s.blank}>
      <Animal name="kookaburra" mood="happy" size={120} title="Kooka" />
      <Bubble><h2>Your scorecard starts with one round</h2><p style={{ margin: "6px 0 14px" }}>Play the daily mix. Then you see eight skills here, what stays in your memory, and the points where you get stuck.</p><LinkButton href="/play/daily"><Icon name="play" />Play the daily mix</LinkButton></Bubble>
    </div>
  );
}
