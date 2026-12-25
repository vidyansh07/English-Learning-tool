"use client";
/** A speaking lesson: the tasks that fit its title, easiest first, and the next one each time it is played. */
import { useEffect, useRef, useState } from "react";
import { useLessonSave } from "@/components/exercise/lesson";
import { Loading, LoadProblem } from "@/components/exercise/round";
import { GameTop } from "@/components/games/GameFrame";
import { TalkTask } from "@/components/talk/TalkTask";
import { Button } from "@/components/ui";
import type { Blueprint } from "@/content/schema";
import { loadPack } from "@/content/load";
import { useStore } from "@/store/store";
import type { LessonInfo } from "./exit";
import type { Outcome } from "./LessonDone";

/** The curriculum names the tasks. Without them: spoken ones of the same stage, easiest first. */
export function tasksFor(all: Blueprint[], { tasks = [], stage }: Pick<LessonInfo, "tasks" | "stage">): Blueprint[] {
  const named = tasks.flatMap((id) => all.find((b) => b.id === id) ?? []);
  return named.length ? named : all.filter((b) => b.stage === stage && b.channel !== "email" && b.channel !== "whatsapp").sort((a, b) => a.level - b.level).slice(0, 4);
}

export function LessonTalk({ lesson, exitHref, onFinish }: { lesson: LessonInfo; exitHref: string; onFinish: (o: Outcome) => void }) {
  const save = useLessonSave();
  const [list, setList] = useState<Blueprint[] | null>(null), [error, setError] = useState(false), [n, setN] = useState(0);
  const [at, setAt] = useState(() => useStore.getState().lessons[lesson.id]?.plays ?? 0), [scored, setScored] = useState(false);
  const best = useRef(0);
  useEffect(() => {
    let on = true;
    setError(false);
    loadPack("blueprints").then((all) => { if (on) setList(tasksFor(all, lesson)); }, () => { if (on) setError(true); });
    return () => { on = false; };
  }, [lesson, n]);
  if (error) return <LoadProblem title={lesson.title} exitHref={exitHref} retry={() => setN((x) => x + 1)} />;
  if (!list?.length) return <Loading title={lesson.title} exitHref={exitHref} />;
  const task = list[at % list.length]!;
  return (
    <>
      <GameTop title={lesson.title} exitHref={exitHref}>{!scored && list.length > 1 && <Button colour="plain" size="small" icon="shuffle" onClick={() => setAt((x) => x + 1)}>Another task</Button>}</GameTop>
      <TalkTask key={task.id} blueprint={task} game="lesson" onScored={(x) => { best.current = Math.max(best.current, x); setScored(true); save?.(best.current); }} onContinue={() => onFinish({ score: best.current })} />
    </>
  );
}
