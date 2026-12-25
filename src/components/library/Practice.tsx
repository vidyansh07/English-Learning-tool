"use client";
/** A few questions inside a library page. Full sessions, with lives and summaries, live in /play. */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { ExerciseView, SKIPPED } from "@/components/exercise/ExerciseView";
import { tidy } from "@/components/exercise/FeedbackPanel";
import { Settle } from "@/components/exercise/parts";
import { rightAnswer, sayAfter } from "@/components/exercise/session";
import { Button, Hindi, Icon, LinkButton, SayButton } from "@/components/ui";
import type { Maker } from "@/engine/makers";
import { PASS, type Exercise, type Result } from "@/engine/types";
import { newSession } from "@/lib/useMakers";
import { playSound } from "@/lib/sfx";
import { useReady, useStore } from "@/store/store";
import s from "./practice.module.css";

export interface PracticeProps {
  makers: Maker[];
  count: number;
  /** Where "Practise more" leads. */
  more?: { href: string; label: string };
  onClose?: () => void;
}
export function Practice(props: PracticeProps) {
  const ready = useReady(), [run, setRun] = useState(0);
  if (!ready) return null;
  return <Round key={run} {...props} onAgain={() => setRun(run + 1)} />;
}
function Round({ makers, count, more, onClose, onAgain }: PracticeProps & { onAgain: () => void }) {
  const answer = useStore((st) => st.answer);
  // Choose once: saving an answer must not reshuffle the questions.
  const [list, setList] = useState<Exercise[]>(() => newSession(makers, { count, review: 0.6 }));
  const [at, setAt] = useState(0), [last, setLast] = useState<Result | null>(null), [right, setRight] = useState(0);
  const next = useRef<HTMLDivElement>(null), combo = useRef(0);
  const ex = list[at], ok = last !== null && last.score >= PASS;
  const box = useRef<HTMLDivElement>(null), place = useStayPut(box, ex);
  if (!list.length) return <p className="muted">Nothing to practise here with sound and microphone off.</p>;

  if (!ex) {
    const all = right === list.length;
    return (
      <div className={s.done} role="status" ref={box}>
        <p className={s.score}><strong className="num" data-low={right * 2 < list.length || undefined}>{right}</strong> of {list.length} right</p>
        <p className="muted">{all ? "It is in your head. Now use it once today." : "The ones you missed will come back in your daily review."}</p>
        <Settle><div className={s.after}>{more && <LinkButton href={more.href}>{more.label}</LinkButton>}<Button colour="quiet" icon="refresh" onClick={onAgain}>Try again</Button>{onClose && <Button colour="plain" onClick={onClose}>Close</Button>}</div></Settle>
      </div>
    );
  }
  const onResult = (r: Result) => {
    if (last) return;
    if (r.score === SKIPPED) { setList(list.filter((x) => x !== ex)); return; } // the device cannot play or hear it: not a mistake
    const good = r.score >= PASS;
    combo.current = good ? combo.current + 1 : 0;
    answer(ex, r, { game: "library", combo: combo.current });
    playSound(good ? "right" : "wrong");
    setLast(r);
    if (good) setRight((n) => n + 1);
    requestAnimationFrame(() => { const b = next.current?.querySelector("button"); b?.focus({ preventScroll: true }); b?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); });
  };
  const said = sayAfter(ex);
  return (
    // No sticky button here: at the bottom of a library page it would slide under the tab bar.
    <div className={s.round} ref={box} style={{ "--dock": "static" } as CSSProperties}>
      <ol className={s.dots} aria-label={`Question ${at + 1} of ${list.length}`}>{list.map((e, i) => <li key={e.id} data-state={i < at ? "done" : i === at ? "now" : "next"} />)}</ol>
      <ExerciseView key={ex.id} exercise={ex} onResult={onResult} locked={last !== null} />
      <div aria-live="polite">
        {last && <div className={ok ? s.good : s.miss}>
          <p className={s.verdict}><Icon name={ok ? "check" : "x"} />{ok ? "Right" : "Not yet"}</p>
          {!ok && <p className={s.answer}>{said ?? rightAnswer(ex)}{said && <SayButton text={said} size={20} />}</p>}
          {ex.why && <p>{tidy(ex.why)}</p>}
          {ex.hindiAfter && <Hindi>{ex.hindiAfter}</Hindi>}
        </div>}
      </div>
      {/* On a phone the tab bar lies over the bottom of the page: the button has to stop above it. */}
      {last && <div ref={next}><Button wide style={{ scrollMarginBottom: "calc(var(--tabbar) + env(safe-area-inset-bottom) + 20px)" }} onClick={() => { place(); setLast(null); setAt(at + 1); }}>{at + 1 < list.length ? "Next" : "See my score"}</Button></div>}
    </div>
  );
}

/**
 * ExerciseView starts every question at the top of the window, which is right for a game but not in the
 * middle of a page. This keeps the round where the reader left it, just under the header at the highest.
 * Returns a function to call right before the question changes.
 */
function useStayPut(box: RefObject<HTMLDivElement | null>, question: unknown): () => void {
  const top = useRef<number | null>(null), page = useRef(0);
  const HEADER = 84;
  const remember = () => { page.current = window.scrollY; top.current = box.current ? Math.max(HEADER, box.current.getBoundingClientRect().top) : null; };
  useLayoutEffect(() => { if (top.current === null) remember(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let frames = 0, f = 0;
    const back = () => {
      const el = box.current, dialog = el?.closest("dialog");
      if (!el || dialog) { window.scrollTo({ top: page.current, behavior: "instant" }); dialog?.scrollTo({ top: 0 }); }
      else window.scrollBy({ top: el.getBoundingClientRect().top - (top.current ?? HEADER), behavior: "instant" });
      if (++frames < 3) f = requestAnimationFrame(back);
    };
    back();
    return () => cancelAnimationFrame(f);
  }, [question]); // eslint-disable-line react-hooks/exhaustive-deps
  return remember;
}
