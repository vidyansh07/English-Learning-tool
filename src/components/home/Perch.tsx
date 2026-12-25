"use client";
/** Kooka on a branch: the greeting and the one thing that matters most right now. When the plan is done, a calm goodbye. */
import { Animal } from "@/components/art/Animal";
import { GumBranch, Hills } from "@/components/art/Scene";
import { plural } from "@/components/progress/numbers";
import { Bubble, Icon, IconButton, LinkButton } from "@/components/ui";
import { nextLesson } from "@/engine/curriculum";
import type { DayCount, State } from "@/store/state";
import { useStore } from "@/store/store";
import { fromToday, greeting, minutesOf, partOfDay } from "./day";
import { reviewsLeft, type Message } from "./agenda";
import s from "./perch.module.css";

/** `message` is null when the plan is done. */
interface Props { now: number; name?: string; message: Message | null; today: DayCount; data: State }
export function Perch({ now, name, message: m, today, data }: Props) {
  const part = partOfDay(now), dismiss = useStore((st) => st.dismiss), id = m?.id;
  return (
    <section className={s.scene} data-part={part} aria-label="Kooka's message">
      <Sky night={part === "night"} />
      <Hills className={s.hills} />
      <h1 className={s.hello}>{greeting(now, name)}</h1>
      <div className={s.bird}><Animal name="kookaburra" mood={m?.mood ?? "happy"} size={200} title="Kooka" /><GumBranch className={s.branch} /></div>
      <Bubble tail="none" className={s.bubble}>
        {m ? (
          <>
            <h2 className={s.title}>{m.title}</h2>
            {m.rule && <p className={s.rule}><Icon name="pen" size={22} /><span><span className={s.what}>The point: </span>{m.rule}</span></p>}
            <p>{m.why}</p>
            {m.how && <p className={s.fix}><Icon name="bulb" size={24} /><span><span className="sr">What to do: </span>{m.how}</span></p>}
            {m.action && <LinkButton href={fromToday(m.action.href)} wide>{m.action.label}</LinkButton>}
            {id && <IconButton name="x" label="Hide this tip for three days" className={s.close} onClick={() => dismiss(id)} />}
          </>
        ) : <Done today={today} data={data} now={now} />}
        <LinkButton href="/progress" colour="plain" icon="chart" className={s.more}>See all my progress</LinkButton>
      </Bubble>
    </section>
  );
}

function Done({ today, data, now }: { today: DayCount; data: State; now: number }) {
  const left = reviewsLeft(data, now), next = nextLesson(data.lessons), late = ["evening", "night"].includes(partOfDay(now));
  return (
    <>
      <h2 className={s.title}>Today is done. Good work.</h2>
      <p>{plural(minutesOf(today.ms), "minute")} of practice and {plural(today.right, "right answer")}{today.talks > 0 && <>, with {plural(today.talks, "talk")} out loud</>}. Sleep does the rest: your brain files new words at night.</p>
      {next && <p className="muted">Next on your path tomorrow: {next.title}.</p>}
      {left > 0 ? <LinkButton href={fromToday("/play/review")} colour="quiet" wide>{late ? "Evening recall" : "Quick recall"}: {plural(left, "item")}</LinkButton> : <LinkButton href="/play" colour="quiet" wide>Play one more for fun</LinkButton>}
    </>
  );
}

const STARS = [[8, 22], [22, 58], [36, 16], [52, 40], [64, 12], [78, 64], [90, 26], [46, 74]];
function Sky({ night }: { night: boolean }) {
  return <div className={s.sky} aria-hidden><span className={s.sun} />{night && STARS.map(([x, y]) => <span key={x} className={s.star} style={{ left: `${x}%`, top: `${y}%` }} />)}</div>;
}
