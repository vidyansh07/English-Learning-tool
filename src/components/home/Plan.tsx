"use client";
/** Today's plan as a short trail. One step is open at a time; finished ones get a tick. */
import Link from "next/link";
import { Animal } from "@/components/art/Animal";
import { coachAnimal } from "@/components/art/CoachSays";
import { Bar, Icon, LinkButton } from "@/components/ui";
import type { PlanStep } from "@/engine/rewards";
import { fromToday, minutesOf } from "./day";
import s from "./plan.module.css";

export function Plan({ steps, ms, goal, done }: { steps: PlanStep[]; ms: number; goal: number; done: boolean }) {
  const now = steps.findIndex((x) => !x.done), left = steps.filter((x) => !x.done).reduce((t, x) => t + x.minutes, 0), total = steps.reduce((t, x) => t + x.minutes, 0);
  const spent = minutesOf(ms), finished = steps.filter((x) => x.done).length;
  return (
    <section className={s.plan} aria-labelledby="plan">
      <div className={s.head}>
        <h2 id="plan">{done ? "Today's plan is done" : finished ? `About ${left} minutes left today` : `Today's plan: ${total} minutes`}</h2>
        <p className="muted num">{finished} of {steps.length} steps</p>
      </div>
      <ol className={s.steps}>
        {steps.map((x, i) => {
          const state = x.done ? "done" : i === now ? "now" : "later";
          return (
            <li key={x.id} data-state={state} aria-current={state === "now" ? "step" : undefined}>
              <span className={s.mark}>{x.done ? <Icon name="check" size={26} /> : <Animal name={coachAnimal(x.coach)} mood={state === "now" ? "happy" : "calm"} size={state === "now" ? 58 : 42} />}</span>
              <div className={s.body}>
                {state === "later" ? <Link href={fromToday(x.href)} className={s.title}>{x.title}</Link> : <strong className={s.title}>{x.title}</strong>}
                <span className={s.why}>{x.done ? "Done" : state === "now" ? x.why : x.started ? "Started, not finished" : `${x.minutes} min`}</span>
                {state === "later" && x.started && <LinkButton href={fromToday(x.href)} colour="quiet" size="small" className={s.again}>Continue, {x.minutes} min</LinkButton>}
                {state === "now" && <LinkButton href={fromToday(x.href)} colour="wattle" size="big" wide icon="play">{x.started ? "Continue" : finished ? "Next step" : "Start"}, {x.minutes} min</LinkButton>}
              </div>
            </li>
          );
        })}
      </ol>
      <div className={s.goal}>
        <Bar value={spent} max={goal} colour={spent >= goal ? "gum" : "wattle"} label={`Daily goal: ${spent} of ${goal} minutes`} />
        <p className="small muted">{spent >= goal ? <>Daily goal reached: <span className="num">{spent}</span> minutes of practice today.</> : <><span className="num">{spent}</span> of your {goal} minutes today. <Link href="/settings">Change goal</Link></>}</p>
      </div>
    </section>
  );
}
