"use client";
/** The two games worth playing first: one picked by the day, one picked by the learner's own mistakes. */
import { Animal } from "@/components/art/Animal";
import { coachAnimal } from "@/components/art/CoachSays";
import { LinkButton, tone } from "@/components/ui";
import { SKILLS } from "@/content/schema";
import { coachFor } from "@/engine/coaches";
import type { Game } from "@/engine/games";
import { ratingOf, SKILL_INFO } from "@/engine/rating";
import { mainWeak } from "@/engine/stuck";
import { fixHref, tagStats } from "@/engine/stuck";
import type { State } from "@/store/state";
import { useNow } from "@/store/store";
import { GameArt } from "./GameArt";
import type { GameRecord } from "./records";
import { recordLine } from "./Tile";
import s from "./play.module.css";

export function Features({ data, pick, record }: { data: State; pick: Game; record: GameRecord }) {
  const now = useNow(), weak = mainWeak(data, now), stat = weak && tagStats(data, now).find((t) => t.tag === weak.tag);
  const skill = [...SKILLS].sort((a, b) => ratingOf(data.ratings, a) - ratingOf(data.ratings, b))[0]!, started = Object.keys(data.ratings).length > 0;
  const coach = weak ? coachFor(weak.skill) : coachFor(started ? skill : "words");
  return (
    <div className={s.features}>
      <section className={s.pick} style={tone("wattle")} aria-labelledby="pick">
        <div className={s.marquee}><GameArt id={pick.id} /><Animal name={coachAnimal(pick.coach)} mood="wow" size={96} /></div>
        <div className={s.pickText}><h2 id="pick">Today&apos;s pick: {pick.title}</h2><p>{pick.blurb}</p><LinkButton href={`/play/${pick.id}`} size="big" icon="play">Play, {pick.minutes} min</LinkButton><p className="small">{recordLine(record)}</p></div>
      </section>
      <section className={s.weak} style={tone("bottlebrush")} aria-labelledby="weak">
        <div>
          {weak ? <><h2 id="weak">Your weak point: {SKILL_INFO[weak.skill].block}</h2><p>{stat && stat.seen > 1 ? `You got ${stat.right} of your last ${stat.seen} right on one point here` : "You missed one point here"}: {weak.label}. Eight questions, only on this.</p></>
            : started ? <><h2 id="weak">Your lowest skill: {SKILL_INFO[skill].name.toLowerCase()}</h2><p>{SKILL_INFO[skill].about} Ten questions at your level will move it.</p></>
            : <><h2 id="weak">I do not know your weak spot yet</h2><p>Play the daily mix. After about 25 answers I can build a round around your own mistakes.</p></>}
          <LinkButton href={weak ? fixHref(weak.tag) : started ? `/play/skill?skill=${skill}` : "/play/daily"} colour="bottlebrush">{weak ? "Fix it now" : started ? "Train it" : "Play the daily mix"}</LinkButton>
        </div>
        <Animal name={coachAnimal(coach.id)} mood="thinking" size={108} title={coach.name} />
      </section>
    </div>
  );
}
