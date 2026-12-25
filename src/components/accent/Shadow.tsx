"use client";
import { useMemo, useState } from "react";
import { IconButton } from "@/components/ui";
import type { SoundLesson } from "@/content/schema";
import { makersFrom } from "@/engine/makers";
import type { ExerciseOf } from "@/engine/types";
import { SayIt } from "./SayIt";
import s from "./trainer.module.css";

/** Shadowing: hear a sentence, say it, compare. One sentence at a time. */
export function Shadow({ lesson }: { lesson: SoundLesson }) {
  const list = useMemo(() => makersFrom({ sounds: [lesson] }).filter((m) => m.kind === "say").map((m) => m.make(Math.random) as ExerciseOf<"say">), [lesson]);
  const [at, setAt] = useState(0), [best, setBest] = useState<Record<number, number>>({});
  const ex = list[at]!;
  return (
    <section className={s.trainer} aria-labelledby="shadow">
      <div className="between"><div className="stack-s"><h2 id="shadow">Copy the sentence</h2><p className="muted">Listen, say it at the same speed, then hear both voices.</p></div></div>
      <div className={s.stage}><SayIt key={at} text={ex.text} exercise={ex} game="accent" onScore={(v) => setBest((b) => ({ ...b, [at]: Math.max(v, b[at] ?? 0) }))} /></div>
      <nav className={s.steps} aria-label="Sentences">
        <IconButton name="back" label="Previous sentence" disabled={at === 0} onClick={() => setAt(at - 1)} />
        <div className={s.pips}>{list.map((x, i) => <button key={x.card} type="button" className={`${s.pip} ${(best[i] ?? 0) >= 0.8 ? s.good : best[i] !== undefined ? s.tried : ""}`} aria-current={i === at} aria-label={`Sentence ${i + 1}${(best[i] ?? 0) >= 0.8 ? ", clear" : best[i] !== undefined ? ", tried" : ""}`} onClick={() => setAt(i)}><span>{i + 1}</span></button>)}</div>
        <IconButton name="arrow" label="Next sentence" disabled={at === list.length - 1} onClick={() => setAt(at + 1)} />
      </nav>
    </section>
  );
}
