"use client";
/** A quick stop between rounds: only a, an and the are missing, and you put them back one by one. */
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { buzz, playSound } from "@/lib/sfx";
import m from "./memory.module.css";
import { smallGaps, whySmall, type Script } from "./script";

const CHOICES = ["a", "an", "the"] as const;
export function SmallWords({ script, onDone }: { script: Script; onDone: (r: { right: number; total: number }) => void }) {
  const gaps = useMemo(() => smallGaps(script), [script]);
  const [picked, setPicked] = useState<string[]>([]);
  const at = picked.length, cur = gaps[at], last = picked.length - 1;
  const right = picked.filter((p, i) => p === gaps[i]!.answer).length;
  const box = useRef<HTMLParagraphElement>(null), next = useRef<HTMLDivElement>(null);
  const pick = (c: string) => { if (!cur) return; const ok = c === cur.answer; playSound(ok ? "right" : "wrong"); if (!ok) buzz(30); setPicked([...picked, c]); };

  useEffect(() => {
    const key = (e: KeyboardEvent) => { const i = Number(e.key) - 1; if (CHOICES[i] && !e.metaKey && !e.ctrlKey && !e.altKey) pick(CHOICES[i]); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  useEffect(() => { if (cur) box.current?.querySelector(`[data-now]`)?.scrollIntoView({ block: "center", behavior: "smooth" }); else next.current?.querySelector("button")?.focus({ preventScroll: true }); }, [cur]);

  const first = gaps[0]!.word.i, end = gaps.at(-1)!.word.i;
  const byWord = new Map(gaps.map((g, i) => [g.word.i, i]));
  const wrong = last >= 0 && picked[last] !== gaps[last]!.answer ? whySmall(gaps[last]!, picked[last]!) : "";
  return (
    <>
      <div className={m.speech}>
        <p className={`${m.lines} ${m.linesSmall}`} ref={box}>
          {script.words.filter((w) => w.i >= Math.max(0, first - 12) && w.i <= end + 8).map((w) => {
            const g = byWord.get(w.i);
            if (g === undefined) return <span key={w.i}>{w.para && <br />}{w.pre}{w.core}{w.post} </span>;
            const done = g < at, ok = picked[g] === gaps[g]!.answer;
            return <span key={w.i}>{w.para && <br />}{w.pre}{done ? <span className={ok ? m.ok : m.fixed}>{w.core}<span className="sr">{ok ? " (right)" : " (corrected)"}</span></span> : <span className={`${m.hole} ${g === at ? m.holeNow : ""}`} data-now={g === at || undefined}><span className="sr">{g === at ? "current gap" : "gap"}</span></span>}{w.post} </span>;
          })}
        </p>
      </div>
      <div className={m.dock}>
        <div className={m.choiceHint} aria-live="polite">{wrong ? <span className={m.whyWrong}>{wrong}</span> : cur ? <span className="muted">Which one does the script use?</span> : <strong>{right} of {gaps.length} small words are in place.</strong>}</div>
        {cur ? <div className={m.choices}>{CHOICES.map((c) => <Button key={c} size="big" colour="wattle" onClick={() => pick(c)}>{c}</Button>)}</div>
          : <div ref={next}><Button size="big" wide onClick={() => onDone({ right, total: gaps.length })}>Next: first letters</Button></div>}
      </div>
    </>
  );
}
