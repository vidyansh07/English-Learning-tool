"use client";
/** Kooka's own speaking test. Home, microphone check, the five parts, then the result. */
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { GameTop } from "@/components/games/GameFrame";
import { useCanTalk } from "@/components/games/client/useCanTalk";
import { holdBadges } from "@/components/exercise/NewBadges";
import { useScoreTalk } from "@/components/talk/Scorecard";
import { Button, Empty, Skeleton } from "@/components/ui";
import { loadPack } from "@/content/load";
import type { ExamTask } from "@/content/schema";
import { wordCount } from "@/engine/text";
import { stopSpeaking } from "@/lib/speech/tts";
import { useReady, useStore } from "@/store/store";
import { ExamHome } from "./ExamHome";
import { ExamResult } from "./ExamResult";
import { ExamRun } from "./ExamRun";
import { MicCheck } from "./MicCheck";
import { clearRun, readRun, saveRun, type SavedRun } from "./saved-run";
import { buildTest, emptyReport, PARTS, rememberTest, scoreTest, talkTitle, usedLastTime, type Answer, type ExamScore, type Marked, type Version } from "./plan";

const EXIT = "/talk", TITLE = "Business Speaking Test";
type Step = { at: "home" } | { at: "mic" } | { at: "run"; test: ExamTask[]; written: boolean; answers: Answer[] } | { at: "result"; marked: Marked[]; score: ExamScore };

export function Exam() {
  const ready = useReady(), router = useRouter(), canTalk = useCanTalk(), scoreTalk = useScoreTalk(), finishExam = useStore((st) => st.finishExam);
  const [tasks, setTasks] = useState<ExamTask[] | null>(null), [failed, setFailed] = useState(false), [tries, setTries] = useState(0);
  const [version, setVersion] = useState<Version>("full"), [step, setStep] = useState<Step>({ at: "home" });
  const saved = useRef(false), [open, setOpen] = useState<SavedRun | null>(null);
  useEffect(() => { let on = true; setFailed(false); loadPack("exam").then((x) => { if (on) setTasks(x); }, () => { if (on) setFailed(true); }); return () => { on = false; }; }, [tries]);
  useEffect(() => stopSpeaking, []);
  useEffect(() => { if (tasks && step.at === "home") setOpen(readRun(tasks)); }, [tasks, step.at]);

  const go = (next: Step) => { stopSpeaking(); setStep(next); window.scrollTo({ top: 0 }); };
  const begin = (written: boolean) => {
    const test = buildTest(tasks!, version, usedLastTime(tasks!, useStore.getState()));
    rememberTest(test);
    saved.current = false;
    go({ at: "run", test, written, answers: [] });
  };
  const resume = (run: SavedRun) => { saved.current = false; setVersion(run.version); go({ at: "run", test: run.test, written: run.written, answers: run.answers }); };
  const finish = (answers: Answer[], written: boolean) => {
    if (saved.current) return;
    saved.current = true;
    clearRun();
    const marked = answers.map((a): Marked => {
      const enough = a.spoken && wordCount(a.spoken.text) > 0;
      const report = enough ? scoreTalk(a.spoken!, { game: "exam", title: talkTitle(a.task), keyPoints: a.task.keyPoints, level: a.task.level, skill: a.task.part === 3 ? "money" : undefined }) : emptyReport(a.task);
      return { ...a, report, score: enough ? report.overall : 0 };
    });
    const score = scoreTest(marked);
    finishExam({ overall: score.overall, parts: score.parts, scores: score.scores, ai: false, written, short: version === "short" });
    holdBadges(); // shown inside the result, not on top of it
    go({ at: "result", marked, score });
  };

  const top = <GameTop title={TITLE} exitHref={EXIT} />;
  if (failed) return <>{top}<Empty title="The test did not load" action={<Button onClick={() => setTries((n) => n + 1)}>Try again</Button>}>Check your internet connection. Once loaded, the questions also work offline.</Empty></>;
  if (!ready || !tasks) return <>{top}<div className="stack"><Skeleton h={180} /><Skeleton h={320} /></div></>;
  if (PARTS.some((p) => !tasks.some((t) => t.part === p.n))) return <>{top}<Empty title="The test is not ready yet">Some of its questions are missing in this version of the app.</Empty></>;
  if (step.at === "run") return <ExamRun test={step.test} written={step.written} given={step.answers} onSave={(answers) => saveRun({ test: step.test, answers, written: step.written, version })} onDone={(a) => finish(a, step.written)} onLeave={() => { stopSpeaking(); router.push(EXIT); }} />;
  return (
    <>
      {top}
      {step.at === "home" && <ExamHome tasks={tasks} version={version} setVersion={setVersion} canTalk={canTalk} open={open} onResume={resume} onForget={() => { clearRun(); setOpen(null); }} onStart={() => go({ at: "mic" })} onWritten={() => begin(true)} />}
      {step.at === "mic" && <MicCheck onReady={() => begin(false)} onWritten={() => begin(true)} />}
      {step.at === "result" && <ExamResult marked={step.marked} score={step.score} short={version === "short"} onAgain={() => go({ at: "home" })} exitHref={EXIT} />}
    </>
  );
}
