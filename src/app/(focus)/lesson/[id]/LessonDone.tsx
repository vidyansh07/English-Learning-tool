"use client";
import { useEffect } from "react";
import { Celebrate } from "@/components/art/Celebrate";
import { CoachSays } from "@/components/art/CoachSays";
import type { SessionSummary } from "@/components/exercise/contract";
import { NewBadges } from "@/components/exercise/NewBadges";
import { Settle } from "@/components/exercise/parts";
import { factsOf, Facts, MissList } from "@/components/exercise/Summary";
import { Button, Icon, LinkButton, tone } from "@/components/ui";
import { LESSONS, lessonStatus, nextLesson } from "@/engine/curriculum";
import { playSound } from "@/lib/sfx";
import { useStore } from "@/store/store";
import { backLabel, lessonHref, PATH, type LessonInfo } from "./exit";
import s from "./lesson.module.css";

export interface Outcome { score: number; session?: SessionSummary }
const TEXT = { 3: { head: "Three stars. Clean work", line: "You can use this with a client today." }, 2: { head: "Lesson done, and it shows", line: "One more round another day can bring the third star." }, 1: { head: "Lesson done", line: "The next one is open. Come back to this one when you want more stars." } } as const;

/** The lesson is already saved when this screen opens (see LessonScreen). */
export function LessonDone({ lesson, outcome, gain, exitHref, onAgain }: { lesson: LessonInfo; outcome: Outcome; /** XP for finishing. */ gain: number; exitHref: string; onAgain: () => void }) {
  const { score, session } = outcome, all = useStore((st) => st.lessons);
  useEffect(() => { playSound("win"); window.scrollTo({ top: 0 }); }, []);
  const stars = score >= 0.95 ? 3 : score >= 0.8 ? 2 : 1;
  const following = LESSONS[LESSONS.findIndex((l) => l.id === lesson.id) + 1], next = following && lessonStatus({ ...all, [lesson.id]: true }, following.id) !== "locked" ? following : nextLesson(all);
  const unitDone = lesson.unit.lessons.every((l) => l.id === lesson.id || l.id in all), xp = gain + (session?.xp ?? 0);
  // Started from Today: the plan goes on there, so that is the main button.
  const onPath = exitHref === PATH, more = next && next.id !== lesson.id ? lessonHref(next.id, exitHref) : null;
  const back = <LinkButton href={exitHref} colour={onPath ? "quiet" : undefined} size={onPath ? undefined : "big"}>{backLabel(exitHref)}</LinkButton>, repeat = <Button colour="quiet" onClick={onAgain}>Play again</Button>;
  return (
    <Settle><div className={s.done} style={tone(lesson.unit.colour)}>
      {stars >= 2 && <Celebrate />}
      <div className={s.big} role="img" aria-label={`${stars} of 3 stars`}>{[1, 2, 3].map((n) => <Icon key={n} name="star" size={n === 2 ? 96 : 72} className={n <= stars ? s.on : s.off} style={{ animationDelay: `${n * 0.14}s` }} />)}</div>
      <CoachSays coach={lesson.unit.coach} mood={stars >= 2 ? "wow" : "happy"} size={92}><h1 style={{ fontSize: "1.5rem" }}>{unitDone ? `Unit ${lesson.unit.n} is finished` : TEXT[stars].head}</h1><p className="muted" style={{ marginTop: 4 }}>{unitDone ? `You can now ${lesson.unit.goal.charAt(0).toLowerCase()}${lesson.unit.goal.slice(1)}` : TEXT[stars].line}</p></CoachSays>
      <div className={s.gains}>{session ? <Facts pairs items={factsOf(session, xp)} /> : <Facts items={[{ icon: "gem", colour: "lagoon", value: `+${xp}`, label: "XP for the lesson" }, { icon: "target", colour: "gum", value: `${Math.round(score * 100)}%`, label: "score" }]} />}</div>
      <NewBadges />
      {session && <MissList missed={session.missed} />}
      <div className={s.go}>
        {onPath ? <>{more && <LinkButton href={more} size="big" wide iconEnd="arrow">Next: {next!.title}</LinkButton>}<div className={s.pair}>{repeat}{back}</div></>
          : <>{back}{more ? <div className={s.pair}>{repeat}<LinkButton href={more} colour="quiet">Next lesson</LinkButton></div> : repeat}</>}
      </div>
    </div></Settle>
  );
}
