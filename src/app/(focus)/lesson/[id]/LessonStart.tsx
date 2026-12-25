"use client";
import { CoachSays } from "@/components/art/CoachSays";
import { Button, Chip, Icon, LinkButton, Stars, tone } from "@/components/ui";
import { GameTop } from "@/components/games/GameFrame";
import { lessonStatus, type LessonKind } from "@/engine/curriculum";
import { useStore } from "@/store/store";
import { backLabel, lessonHref, type LessonInfo } from "./exit";
import s from "./lesson.module.css";

export const KIND: Record<LessonKind, { name: string; icon: string }> = { learn: { name: "Learn", icon: "bulb" }, drill: { name: "Practise", icon: "target" }, listen: { name: "Listen and speak", icon: "headphones" }, talk: { name: "Speak", icon: "mic" }, story: { name: "Story", icon: "book" }, lock: { name: "Learn by heart", icon: "lock" }, boss: { name: "Boss client", icon: "shield" } };
export const placeOf = (l: LessonInfo) => l.unit.lessons.findIndex((x) => x.id === l.id) + 1;

export function LessonStart({ lesson, exitHref, ready, onStart }: { lesson: LessonInfo; exitHref: string; ready: boolean; onStart: () => void }) {
  const before = useStore((st) => st.lessons[lesson.id]), { unit } = lesson, kind = KIND[lesson.kind];
  return (
    <>
      <GameTop title={`Unit ${unit.n}: ${unit.title}`} exitHref={exitHref} />
      <div className={s.start} style={tone(unit.colour)}>
        <div className={s.sign}>
          <span className={s.signIcon}><Icon name={kind.icon} size={34} /></span>
          <p className={s.signStep}>{kind.name}, lesson {placeOf(lesson)} of {unit.lessons.length}</p>
          <h2>{lesson.title}</h2>
          <p>{lesson.line}</p>
          {before && <div className="row"><Stars n={before.stars} size={26} /><span>Your best so far</span></div>}
        </div>
        <CoachSays coach={unit.coach} mood="happy" size={92}><p>{before ? "Back for more? The questions are new each time." : `By the end of this unit: ${unit.goal.charAt(0).toLowerCase()}${unit.goal.slice(1)}`}</p></CoachSays>
        <div className="row-wrap"><Chip icon="hash">{lesson.count ?? 8} {(lesson.count ?? 8) <= 2 ? "texts" : "questions"}</Chip><Chip icon="clock">About {Math.max(2, Math.round((lesson.count ?? 8) / 3))} min</Chip>{lesson.kind === "listen" && <Chip icon="mic">Sound and voice</Chip>}</div>
        <div className={s.go}><Button size="big" wide disabled={!ready} onClick={onStart}>{ready ? "Start" : "Getting your questions…"}</Button></div>
      </div>
    </>
  );
}

/** Says exactly which lessons to finish first, in order. */
export function LessonLocked({ lesson, exitHref }: { lesson: LessonInfo; exitHref: string }) {
  const done = useStore((st) => st.lessons), { unit } = lesson;
  const before = unit.lessons.slice(0, placeOf(lesson) - 1).filter((l) => !(l.id in done));
  const next = before.find((l) => lessonStatus(done, l.id) === "open") ?? before[0]!;
  return (
    <>
      <GameTop title={`Unit ${unit.n}: ${unit.title}`} exitHref={exitHref} />
      <div className={s.start} style={tone(unit.colour)}>
        <CoachSays coach={unit.coach} mood="thinking" size={104}><h2>This lesson is not open yet</h2><p style={{ marginTop: 6 }}><strong>{lesson.title}</strong> uses things from {before.length === 1 ? "the lesson before it" : `the ${before.length} lessons before it`}. Finish {before.length === 1 ? "that one" : "those"} and it opens.</p></CoachSays>
        <ol className={s.steps}>{before.slice(0, 5).map((l) => <li key={l.id}><Icon name={KIND[l.kind].icon} size={24} /><span><strong>{l.title}</strong><br /><span className="muted">{l.line}</span></span></li>)}</ol>
        <div className={s.go}><LinkButton href={lessonHref(next.id, exitHref)} size="big" wide>Go to {next.title}</LinkButton><LinkButton href={exitHref} colour="quiet" wide>{backLabel(exitHref)}</LinkButton></div>
      </div>
    </>
  );
}
