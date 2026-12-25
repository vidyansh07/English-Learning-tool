"use client";
/** The thin strip above a question: leave, progress, combo, hearts and the clock. */
import { useEffect, useRef, useState } from "react";
import { Bar, Icon, IconButton } from "@/components/ui";
import { playSound } from "@/lib/sfx";
import s from "./session.module.css";

export function Hearts({ left, of }: { left: number; of: number }) {
  return <span className={s.hearts} role="img" aria-label={`${left} of ${of} hearts left`}>{Array.from({ length: of }, (_, i) => <Icon key={`${i}${i < left}`} name="heart" size={23} className={i < left ? undefined : i === left ? s.lost : s.gone} />)}</span>;
}
export function SessionTop({ onLeave, done, total, label, count, combo, hearts, lives, extra }: { onLeave: () => void; done: number; total: number; label: string; /** Shown instead of the bar when a run has no fixed end. */ count?: string; combo: number; hearts: number | null; lives?: number; /** Second-chance rounds use their own colour. */ extra?: boolean }) {
  return (
    <div className={s.top}>
      <IconButton name="x" label="Leave" onClick={onLeave} />
      {count ? <span className={s.count}>{count}</span> : <div className="grow"><Bar value={done} max={total} colour={extra ? "wattle" : "lagoon"} label={label} /></div>}
      {hearts !== null && lives ? <Hearts left={hearts} of={lives} /> : null}
      <span key={combo} className={`${s.combo} ${combo >= 2 ? s.comboOn : ""}`} aria-label={`${combo} in a row`} role="img"><Icon name="bolt" size={22} />{combo}</span>
    </div>
  );
}

/** Seconds for one question. Pauses while `running` is false or the tab is hidden. Mount a new one per question. */
export function QuestionClock({ seconds, running, onEnd }: { seconds: number; running: boolean; onEnd: () => void }) {
  const [left, setLeft] = useState(seconds);
  const rest = useRef(seconds), end = useRef(onEnd);
  end.current = onEnd;
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const t = setInterval(() => {
      const now = performance.now(), was = rest.current;
      // A hidden tab slows timers down; those seconds are not the learner's fault.
      if (!document.hidden) rest.current = Math.max(0, was - Math.min(0.5, (now - last) / 1000));
      last = now;
      if (rest.current <= 3 && Math.ceil(rest.current) < Math.ceil(was) && rest.current > 0) playSound("tick");
      setLeft(rest.current);
      if (rest.current === 0) { clearInterval(t); end.current(); }
    }, 100);
    return () => clearInterval(t);
  }, [running]);
  const low = left <= Math.min(5, seconds / 3);
  return <div className={`${s.clock} ${low ? s.clockLow : ""}`} role="timer" aria-label={`${Math.ceil(left)} seconds left`}><div className={s.clockTrack}><div className={s.clockFill} style={{ transform: `scaleX(${left / seconds})` }} /></div><span className={s.clockNo} aria-hidden="true">{Math.ceil(left)}</span></div>;
}
