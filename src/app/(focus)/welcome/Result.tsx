"use client";
/** The end of the first visit: where you start, what to fix first, and today's plan. */
import Link from "next/link";
import { useEffect, useMemo } from "react";
import { Animal } from "@/components/art/Animal";
import { Celebrate } from "@/components/art/Celebrate";
import { coachAnimal } from "@/components/art/CoachSays";
import { nextStep, todaysPlan } from "@/components/home/agenda";
import { mainWeak } from "@/engine/stuck";
import { fromToday } from "@/components/home/day";
import { count } from "@/components/progress/numbers";
import { Bubble, Icon, LinkButton } from "@/components/ui";
import { SKILLS } from "@/content/schema";
import { coachFor } from "@/engine/coaches";
import { overall, RANKS, ratingOf, SKILL_INFO } from "@/engine/rating";
import { useData, useProfile, useStore } from "@/store/store";
import type { Placed } from "./placement";
import s from "./welcome.module.css";

export function Ready({ placed }: { placed: Placed | null }) {
  const data = useData(), { name } = useProfile(), setProfile = useStore((x) => x.setProfile);
  useEffect(() => { setProfile({ onboarded: true }); }, [setProfile]);
  // The same plan and the same weak point as on Today.
  const { plan, weak } = useMemo(() => { const now = Date.now(); return { plan: todaysPlan(data, now), weak: placed?.weak ? mainWeak(data, now) : null }; }, [data, placed]);
  const minutes = plan.reduce((t, p) => t + p.minutes, 0), hey = name ? `, ${name}` : "", rating = overall(data.ratings), next = RANKS[1]!, first = nextStep(plan) ?? plan[0]!;
  const scale = rating < next.min ? `At ${count(next.min)} you can play for the first rank, ${next.name}.` : `You can already play for the first rank, ${next.name}.`;
  return (
    <div className={s.result}>
      {placed && <Celebrate />}
      <div className={s.says}><Bubble tail="none" className={s.bubble}><h1>{placed ? `You start at ${count(rating)}${hey}.` : `You are ready${hey}.`}</h1><p>{placed ? `${placed.right} of ${placed.total} right. This number is your rating, and it moves with every answer. ${scale}` : "I will find your level while you play. Each answer moves your rating a little."}</p></Bubble><Animal name="kookaburra" mood="wow" size={148} title="Kooka" /></div>
      {placed && <>
        <div className={s.two}>
          {placed.strong && <section data-kind="strong"><Animal name={coachAnimal(coachFor(placed.strong.skill).id)} mood="happy" size={64} /><div><h2>Strongest</h2><p>{SKILL_INFO[placed.strong.skill].name}</p></div></section>}
          {placed.weak ? <section data-kind="weak"><Animal name={coachAnimal(coachFor((weak ?? placed.weak).skill).id)} mood="thinking" size={64} /><div><h2>Fix first</h2><p>{SKILL_INFO[(weak ?? placed.weak).skill].name}</p></div></section> : <section data-kind="weak"><Animal name="kangaroo" mood="wow" size={64} /><div><h2>No miss at all</h2><p>The next questions are harder.</p></div></section>}
        </div>
        <section className="stack-s">
          <h2>Your starting ratings</h2>
          <ul className={s.skills}>{SKILLS.map((k) => { const m = placed.marks.find((x) => x.skill === k); return <li key={k}><strong>{SKILL_INFO[k].name}</strong>{m ? <><span className={s.dots}>{m.answers.map((ok, i) => <Icon key={i} name={ok ? "check" : "x"} size={16} data-ok={ok || undefined} />)}<span className="sr">{m.right} of {m.total} right</span></span><span className="num">{count(Math.round(ratingOf(data.ratings, k)))}</span></> : <span className={s.later}>{k === "fluency" ? "Your first talk moves it" : "It moves as you play"}</span>}</li>; })}</ul>
        </section>
      </>}
      <section className="stack-s">
        <div className="between"><h2>Your first day</h2><span className="muted num">About {minutes} min</span></div>
        <ol className={s.plan}>{plan.map((p, i) => <li key={p.id}><Link href={fromToday(p.href)}><span className={`${s.planNum} num`}>{i + 1}</span><span className="grow"><strong>{p.title}</strong><span>{p.why}</span></span><span className="muted num">{p.minutes} min</span></Link></li>)}</ol>
      </section>
      <div className="stack center"><p className="muted">Want every script to be about your business? <Link href="/my-story">Fill in My Story</Link> when you have five minutes.</p><LinkButton href="/" colour="plain">See my day</LinkButton></div>
      <div className={s.foot}><LinkButton href={fromToday(first.href)} size="big" wide>Start step {plan.indexOf(first) + 1}, {first.minutes} min</LinkButton></div>
    </div>
  );
}
