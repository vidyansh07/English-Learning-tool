"use client";
/**
 * Shows one exercise of any kind and reports one result.
 *
 * Skipping without a penalty: when a question cannot be answered fairly (the device has no voice,
 * the learner cannot speak right now), the view calls onResult({ score: -1, ms }). A host must then
 * drop the item: do not save it, do not count it, do not show it as wrong. SessionPlayer and Boss do this.
 */
import { useEffect, useRef, useState } from "react";
import { Animal, type Mood } from "@/components/art/Animal";
import { coachAnimal } from "@/components/art/CoachSays";
import { Bubble } from "@/components/ui";
import { coachFor } from "@/engine/coaches";
import type { Exercise } from "@/engine/types";
import type { ExerciseViewProps } from "./contract";
import { cx, Settle } from "./parts";
import { ChoiceView, GapView, MultiView } from "./views/Pick";
import { LadderView, OrderView } from "./views/Order";
import { DictationView, TypeView } from "./views/Write";
import { FixView, missingWord } from "./views/Fix";
import { ListenView, StressView } from "./views/Hear";
import { MatchView } from "./views/Match";
import { PassageView } from "./views/Passage";
import { SayView } from "./views/Say";
import s from "./exercise.module.css";

export const SKIPPED = -1;
interface Props extends ExerciseViewProps {
  /** Face of the coach who asks. Leave out `coach` to use the coach of this skill. */
  mood?: Mood;
  /** "plain" shows the task without a coach, for screens with their own character. */
  frame?: "coach" | "plain";
}

export function ExerciseView(props: Props) { return <One key={props.exercise.id} {...props} />; }

function One({ exercise: ex, onResult, locked = false, mood = "calm", frame = "coach" }: Props) {
  const from = useRef(0), sent = useRef(false), head = useRef<HTMLHeadingElement>(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    from.current = performance.now();
    // Screen readers and keyboards start at the new task; typing questions put the cursor in their field instead.
    if (!["type", "dictation"].includes(ex.kind)) head.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [ex.kind]);
  const send = (score: number, given?: string) => {
    if (sent.current || locked) return;
    sent.current = true;
    if (score !== SKIPPED) setDone(true);
    onResult({ score, ms: Math.round(performance.now() - from.current), given });
  };
  const coach = coachFor(ex.skill);
  const prompt = <h2 ref={head} tabIndex={-1} className={s.prompt}>{ex.kind === "fix" && missingWord(ex) ? "A word is missing. Tap next to the gap." : ex.prompt}</h2>;
  return (
    <div className={cx(s.view, frame === "plain" && s.plain)} data-kind={ex.kind}>
      {frame === "coach" ? <div className={s.ask}><Animal name={coachAnimal(coach.id)} mood={mood} size={74} title={coach.name} /><Bubble className={s.askBubble}>{prompt}</Bubble></div> : prompt}
      <Settle><div className={s.body}>{view(ex, { commit: send, skip: () => send(SKIPPED), locked: locked || done })}</div></Settle>
    </div>
  );
}

function view(ex: Exercise, p: { commit: (score: number, given?: string) => void; skip: () => void; locked: boolean }) {
  switch (ex.kind) {
    case "choice": return <ChoiceView ex={ex} {...p} />;
    case "gap": return <GapView ex={ex} {...p} />;
    case "multi": return <MultiView ex={ex} {...p} />;
    case "type": return <TypeView ex={ex} {...p} />;
    case "dictation": return <DictationView ex={ex} {...p} />;
    case "order": return <OrderView ex={ex} {...p} />;
    case "ladder": return <LadderView ex={ex} {...p} />;
    case "fix": return <FixView ex={ex} {...p} />;
    case "match": return <MatchView ex={ex} {...p} />;
    case "listen": return <ListenView ex={ex} {...p} />;
    case "stress": return <StressView ex={ex} {...p} />;
    case "say": return <SayView ex={ex} {...p} />;
    case "passage": return <PassageView ex={ex} {...p} />;
  }
}
