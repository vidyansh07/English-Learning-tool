"use client";
import { Card, Icon } from "@/components/ui";
import { addDays, streak, weekOf, type Day } from "@/engine/days";
import { activeDays, type State } from "@/store/state";
import { plural } from "@/components/progress/numbers";
import s from "./home.module.css";

const LETTERS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], FULL = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const WORDS = { done: "practised", frozen: "saved by a freeze", today: "today, not done yet", missed: "no practice", future: "still to come" };
export function StreakWeek({ data, day }: { data: State; day: Day }) {
  const active = new Set(activeDays(data)), run = streak(active, day), monday = weekOf(day);
  const week = LETTERS.map((letter, i) => { const d = addDays(monday, i); return { letter, full: FULL[i]!, d, state: active.has(d) ? "done" : run.frozen.includes(d) ? "frozen" : d === day ? "today" : d > day ? "future" : "missed" } as const; });
  return (
    <Card className={s.streak}>
      <div className={s.streakTop}>
        <Icon name="flame" size={46} className={s.bigFlame} data-lit={run.doneToday} />
        <div>
          <h2><strong>{run.current ? `${plural(run.current, "day")} in a row` : "A new streak starts today"}</strong></h2>
          <p className="small muted">{run.current && !run.doneToday ? "Three minutes today keeps it." : run.best > run.current ? `Your best is ${run.best}.` : run.current > 1 ? "This is your best so far." : "One round is enough."}</p>
        </div>
      </div>
      <ol className={s.week}>
        {week.map((x) => <li key={x.d} aria-current={x.d === day ? "date" : undefined}><span className={s.dot} data-day={x.state} aria-hidden>{x.state === "done" ? <Icon name="check" size={20} /> : x.state === "frozen" ? <Snow /> : null}</span><span aria-hidden>{x.letter}</span><span className="sr">{x.full}: {WORDS[x.state]}</span></li>)}
      </ol>
      <p className="small muted">{run.freezesLeft ? `${plural(run.freezesLeft, "freeze")} ready. A freeze covers a missed day by itself.` : "Practise on 7 days to earn a freeze. It covers one missed day."}</p>
    </Card>
  );
}
const Snow = () => <svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.500 12 7l2.500-2.500M9.500 19.500 12 17l2.500 2.500" /></svg>;
