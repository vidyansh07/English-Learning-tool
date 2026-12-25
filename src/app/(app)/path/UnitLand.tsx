"use client";
/** One unit: a hill to walk over, a coach who says what it is for, and eight stops on the road. */
import type { CSSProperties } from "react";
import { Animal } from "@/components/art/Animal";
import { coachAnimal } from "@/components/art/CoachSays";
import { Bubble, Icon, Stars, tone } from "@/components/ui";
import { COACHES } from "@/engine/coaches";
import { lessonStatus, UNITS, type Lesson, type Unit } from "@/engine/curriculum";
import type { State } from "@/store/state";
import { LAND, Thing } from "./Scenery";
import { gaps, PHONE_HEIGHT, road, spots, WIDE_HEIGHT } from "./track";
import s from "./path.module.css";

export const KIND: Record<Lesson["kind"], { icon: string; label: string; minutes: number; voice?: boolean }> = {
  learn: { icon: "bulb", label: "Something new", minutes: 4 }, drill: { icon: "target", label: "Practice round", minutes: 4 }, listen: { icon: "headphones", label: "Listen and copy", minutes: 4, voice: true }, talk: { icon: "mic", label: "Speaking task", minutes: 3, voice: true },
  story: { icon: "book", label: "Short story", minutes: 5 }, lock: { icon: "paper", label: "Script to learn by heart", minutes: 5, voice: true }, boss: { icon: "shield", label: "Boss round", minutes: 4 },
};
const CREST = ["M0 46C160 8 330 4 520 26C720 48 860 20 1000 30V60H0Z", "M0 26C140 40 300 44 460 22C640 0 840 6 1000 44V60H0Z", "M0 38C200 44 330 10 520 12C700 14 820 46 1000 24V60H0Z"];

export function UnitLand({ unit, lessons, currentId, onPick }: { unit: Unit; lessons: State["lessons"]; currentId?: string; onPick: (id: string) => void }) {
  const i = unit.n - 1, at = spots(i), way = road(i, unit.n === UNITS.length), done = unit.lessons.filter((l) => l.id in lessons).length, stars = unit.lessons.reduce((t, l) => t + (lessons[l.id]?.stars ?? 0), 0);
  return (
    <section className={s.unit} style={tone(unit.colour)} id={`unit-${unit.n}`} aria-labelledby={`u-${unit.id}`}>
      <svg className={s.crest} viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden><path d={CREST[i % 3]} /></svg>
      <header className={s.sign}>
        <Animal name={coachAnimal(unit.coach)} mood={done === 8 ? "happy" : "calm"} size={92} title={COACHES[unit.coach].name} />
        <Bubble className={s.says}><h2 id={`u-${unit.id}`}>{unit.n}. {unit.title}</h2><p>{unit.goal}</p><p className={s.count}><span className="num">{done === 8 ? "All 8 stops done" : `${done} of 8 stops`}</span>{stars > 0 && <span className="num"><Icon name="star" size={18} />{stars}<span className="sr"> stars</span></span>}</p></Bubble>
      </header>
      <div className={s.track} style={{ "--h": `${PHONE_HEIGHT}px`, "--hw": `${WIDE_HEIGHT}px` } as CSSProperties}>
        {(["phone", "wide"] as const).map((k) => <svg key={k} className={`${s.road} ${s[k]}`} viewBox={`0 0 100 ${k === "phone" ? PHONE_HEIGHT : WIDE_HEIGHT}`} preserveAspectRatio="none" aria-hidden>
          <path d={way[k].join("")} className={s.edge} /><path d={way[k].join("")} className={s.sand} />
          <path d={way[k].filter((_, n) => unit.lessons[n]!.id in lessons).join("") || "M0 0"} className={s.walked} />
        </svg>)}
        {gaps(i).map((g, n) => <Thing key={n} name={LAND[i]![n]!} className={s.thing} style={{ left: `${g.x}%`, top: g.y }} />)}
        {[27, 51, 74.5].map((x, n) => <Thing key={x} name={LAND[i]![(n + 1) % 3]!} size={n === 1 ? 86 : 72} className={s.thingWide} style={{ left: `${x}%`, top: n === 1 ? 231 : 236 }} />)}
        <ol>
          {unit.lessons.map((l, n) => {
            const status = lessonStatus(lessons, l.id), now = l.id === currentId, p = at[n]!, mine = lessons[l.id];
            return (
              <li key={l.id} className={s.stop} data-status={now ? "now" : status} data-side={p.phone.x > 50 ? "left" : "right"} data-boss={l.kind === "boss" || undefined} style={{ "--x": `${p.phone.x}%`, "--y": `${p.phone.y}px`, "--xw": `${p.wide.x}%`, "--yw": `${p.wide.y}px` } as CSSProperties}>
                <button type="button" onClick={() => onPick(l.id)} aria-current={now ? "step" : undefined} data-stop={l.id}>
                  <span className={s.stone}><Icon name={KIND[l.kind].icon} size={now || l.kind === "boss" ? 36 : 30} />{status === "locked" && <span className={s.padlock}><Icon name="lock" size={15} /></span>}</span>
                  <span className={s.label}>
                    {now && <span className={s.kooka}><Animal name="kookaburra" mood="happy" size={56} /></span>}
                    <span className={s.name}>{l.title}</span>
                    {now ? <span className={s.here}>Your next stop</span> : mine ? <Stars n={mine.stars} size={16} /> : <span className="sr">{status === "locked" ? "Locked" : "Open"}</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
