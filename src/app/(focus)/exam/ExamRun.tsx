"use client";
/** The test itself: a rest before every part, then its questions, one chance each. */
import { useRef, useState } from "react";
import { Animal } from "@/components/art/Animal";
import { Button, IconButton, Sheet, tone } from "@/components/ui";
import type { ExamTask } from "@/content/schema";
import { useSettings } from "@/store/store";
import { PARTS, WRITE_FACTOR, type Answer } from "./plan";
import { Question } from "./Question";
import { useLeaveGuard } from "./useLeaveGuard";
import s from "./exam.module.css";

export function ExamRun({ test, written, given, onSave, onDone, onLeave }: { test: ExamTask[]; written: boolean; /** Answers from before a reload. */ given: Answer[]; /** Returns false when this browser cannot save. */ onSave: (a: Answer[]) => boolean; onDone: (a: Answer[]) => void; onLeave: () => void }) {
  const [answers, setAnswers] = useState<Answer[]>(given), [resting, setResting] = useState(true), [asking, setAsking] = useState(false), [safe, setSafe] = useState(given.length > 0);
  const { timers } = useSettings(), finished = useRef(false);
  const i = answers.length, task = test[Math.min(i, test.length - 1)]!, part = PARTS[task.part - 1]!, inside = test[i - 1]?.part === task.part;
  useLeaveGuard(true, () => setAsking(true));

  const answer = (spoken: Answer["spoken"]) => {
    if (finished.current || answers.length !== i) return;
    const all = [...answers, { task, spoken }];
    if (all.length === test.length) { finished.current = true; onDone(all); return; }
    setAnswers(all); setSafe(onSave(all));
    if (test[all.length]!.part !== task.part) setResting(true);
    window.scrollTo({ top: 0 });
  };
  const inPart = test.filter((t) => t.part === part.n);
  return (
    <>
      <div className={s.top}>
        <IconButton name="x" label="Leave the test" onClick={() => setAsking(true)} />
        <h1 className="sr">Business Speaking Test</h1>
        <div className={s.steps} role="progressbar" aria-label="Test progress" aria-valuemin={0} aria-valuemax={test.length} aria-valuenow={i} aria-valuetext={`${i} of ${test.length} questions answered`}>
          {PARTS.map((p) => <span key={p.n} className={s.stepPart} style={{ ...tone(p.colour), flexGrow: test.filter((t) => t.part === p.n).length }}>{test.map((t, k) => t.part === p.n && <i key={t.id} className={k < i ? s.stepDone : k === i ? s.stepNow : undefined} />)}</span>)}
        </div>
      </div>
      {resting ? (
        <div className={s.middle} style={tone(part.colour)} key={part.n}>
          <div className={s.rest}>
            <Animal name="kangaroo" mood="calm" size={120} title="Roo" />
            <p className={s.restPart}>Part {part.n} of 5</p>
            <h2>{part.title}</h2>
            <p>{part.line}</p>
            <p className={s.restTip}>{part.tip}</p>
          </div>
          <Facts tasks={inPart} timers={timers} written={written} />
          <div className="stack-s center"><Button size="big" wide onClick={() => { setResting(false); window.scrollTo({ top: 0 }); }}>{inside ? "Continue" : "Start"} part {part.n}</Button><p className="muted small">{i === 0 ? "" : safe ? `Your ${i === 1 ? "answer is" : `${i} answers are`} saved in this tab. ` : "Keep this page open, because this browser cannot save your answers. "}{timers ? "The clock is stopped. " : ""}Rest as long as you like.</p></div>
        </div>
      ) : <Question key={task.id} task={task} part={part} label={inPart.length > 1 ? `Question ${inPart.indexOf(task) + 1} of ${inPart.length}` : "One question"} written={written} onAnswer={answer} />}
      <Sheet open={asking} onClose={() => setAsking(false)} label="Leave the test?">
        <div className="stack"><h2>Leave the test?</h2><p>{i === 0 ? "Nothing is scored yet." : `You answered ${i} of ${test.length} questions. ${safe ? "They stay saved in this tab until tomorrow, so you can come back and continue. You get a score when you finish." : "We only score a finished test, and this browser cannot save your answers, so they will be lost."}`}</p><div className="stack-s"><Button wide onClick={() => setAsking(false)}>Keep going</Button><Button wide colour="quiet" onClick={onLeave}>Leave the test</Button></div></div>
      </Sheet>
    </>
  );
}
function Facts({ tasks, timers, written }: { tasks: ExamTask[]; timers: boolean; written: boolean }) {
  if (!timers) return null;
  const range = (xs: number[]) => { const a = Math.min(...xs), b = Math.max(...xs); return a === b ? `${a} seconds` : `${a} to ${b} seconds`; };
  return <dl className={s.facts}><div><dt>Questions</dt><dd>{tasks.length}</dd></div><div><dt>To think</dt><dd>{range(tasks.map((t) => t.prepSeconds))}</dd></div><div><dt>{written ? "To write" : "To speak"}</dt><dd>{range(tasks.map((t) => t.talkSeconds * (written ? WRITE_FACTOR : 1)))}</dd></div></dl>;
}


