"use client";
/** The page the learner sees every day: Kooka's one message, today's plan, then everything that keeps you coming back. */
import { useEffect, useMemo, useState } from "react";
import { Celebrate } from "@/components/art/Celebrate";
import { FirstVisit } from "@/components/shell/FirstVisit";
import { Skeleton } from "@/components/ui";
import { dayOf } from "@/engine/days";
import type { Insight } from "@/engine/stuck";
import { dayTotal } from "@/store/state";
import { useData, useNow, useReady, useStore } from "@/store/store";
import { Banners } from "./Banners";
import { DailyWords } from "./DailyWords";
import { planKey, planSeen } from "./day";
import { LeagueLine } from "./LeagueLine";
import { Perch } from "./Perch";
import { todaysMessage, todaysPlan } from "./agenda";
import { Plan } from "./Plan";
import { Quests } from "./Quests";
import { StreakWeek } from "./StreakWeek";
import s from "./home.module.css";

export function Today() {
  const ready = useReady();
  return <><FirstVisit />{ready ? <Ready /> : <Waiting />}</>;
}

function Ready() {
  const data = useData(), now = useNow(), dismiss = useStore((st) => st.dismiss), day = dayOf(now);
  const { plan, main, others } = useMemo(() => { const plan = todaysPlan(data, now); return { plan, ...todaysMessage(data, now, plan) }; }, [data, now]);
  const today = dayTotal(data, day), done = plan.every((p) => p.done);

  const [party, setParty] = useState(false), seen = planSeen(data, day);
  useEffect(() => { if (done && !seen) { setParty(true); dismiss(planKey(day)); } }, [done, seen, day, dismiss]);

  return (
    <div className={s.today}>
      {party && <Celebrate />}
      <Perch now={now} name={data.profile.value.name} message={done ? null : main} today={today} data={data} />
      <div className={s.columns}>
        <Plan steps={plan} ms={today.ms} goal={data.settings.value.dailyMinutes} done={done} />
        <Banners list={mixed(others, 3)} />
        <Quests data={data} day={day} />
        <StreakWeek data={data} day={day} />
        <LeagueLine data={data} now={now} />
      </div>
      <DailyWords day={day} />
    </div>
  );
}

/** Different kinds of message first, so three banners never say the same thing three times. */
function mixed(list: Insight[], max: number): Insight[] {
  const kinds = new Set<Insight["kind"]>(), first = list.filter((i) => !kinds.has(i.kind) && kinds.add(i.kind));
  return [...first, ...list.filter((i) => !first.includes(i))].slice(0, max);
}
function Waiting() {
  return <div className={s.today} aria-busy="true"><Skeleton h={400} /><div className={s.waiting}><Skeleton h={420} /><Skeleton h={420} /></div></div>;
}
