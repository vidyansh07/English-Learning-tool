"use client";
/** What happened, the right answer, the reason, and Next. */
import { useEffect, useRef, type ReactNode } from "react";
import { Button, Hindi, Icon, SayButton, tone } from "@/components/ui";
import type { Exercise } from "@/engine/types";
import { rightAnswer, sayAfter, type Told } from "./session";
import s from "./session.module.css";

/** Content writes "very good → excellent"; on screen we use words and commas. */
export const tidy = (t: string) => t.replace(/\s*→\s*/g, ": ");
/** One line for screen readers; the panel itself is not a live region because it holds the button. */
export function spokenVerdict(ex: Exercise, told: Told): string {
  return `${told.right ? "Right." : told.timedOut ? "Time is up." : "Not yet."} ${!told.right || told.result.score < 1 ? `The answer is ${rightAnswer(ex)}.` : ""} ${tidy(ex.why ?? "")}`;
}

export function FeedbackPanel({ ex, told, combo, onNext, nextLabel = "Next", children }: { ex: Exercise; told: Told; combo: number; onNext: () => void; nextLabel?: string; /** Extra line, e.g. the reaction of a client. */ children?: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), since = useRef(0);
  const { right, result } = told;
  useEffect(() => {
    since.current = performance.now();
    box.current?.querySelector<HTMLButtonElement>("[data-next]")?.focus({ preventScroll: true });
    // Leave room, so the marked question can be scrolled above the panel.
    const main = document.getElementById("main"), el = box.current;
    if (!main || !el) return;
    main.style.transition = "padding-bottom 0.24s cubic-bezier(0.2, 0.9, 0.3, 1)";
    const fit = () => { main.style.paddingBottom = `${el.offsetHeight + 20}px`; };
    const ro = new ResizeObserver(fit);
    ro.observe(el); fit();
    return () => { ro.disconnect(); main.style.transition = ""; main.style.paddingBottom = ""; };
  }, []);
  // A double tap on an answer must not press Next as well.
  const next = () => { if (performance.now() - since.current > 280) onNext(); };
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key === "Enter" && !e.repeat && !document.querySelector("dialog[open]") && !(e.target as HTMLElement)?.closest?.("a,button")) { e.preventDefault(); next(); } };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  });
  // These kinds show their own marks above, so the panel does not repeat the answer.
  const nearly = right && result.score < 1, own = ["say", "match", "passage", "fix", "dictation", "ladder"].includes(ex.kind), answer = rightAnswer(ex), say = sayAfter(ex);
  const show = !own && (!right || nearly || (ex.kind === "type" && ex.answers.length > 1));
  const title = right ? (ex.kind === "type" && nearly ? "Right, check the spelling" : "Right") : told.timedOut ? "Time is up" : "Not yet";
  const share = ex.kind === "passage" ? `${Math.round(result.score * ex.parts.filter((p) => "answer" in p).length)} of ${ex.parts.filter((p) => "answer" in p).length} gaps right. The reasons are above.` : ex.kind === "match" ? `${Math.round(result.score * ex.pairs.length)} of ${ex.pairs.length} pairs right the first time.` : ex.kind === "say" ? `${Math.round(result.score * 100)}% of the words came through.${right ? "" : " Slow down on the marked words."}` : null;
  return (
    <div ref={box} className={s.panel} style={{ ...tone(right ? "gum" : "bottlebrush"), "--on": `var(--${right ? "gum" : "bottlebrush"}-on)` } as React.CSSProperties} data-result={right ? "right" : "wrong"}>
      <div className={s.panelIn}>
        <div className={s.panelText}>
          <div className={s.verdict}><span className={s.badge}><Icon name={right ? "check" : told.timedOut ? "clock" : "x"} size={20} /></span><h2>{title}</h2><span className={s.gain}>{right && combo >= 3 && <span className="num">{combo} in a row</span>}{told.xp > 0 && <span className="num">+{told.xp} XP</span>}{say && <SayButton text={say} label="Hear it" />}</span></div>
          {children}
          {share && <p className={s.why}>{share}</p>}
          {show && <p className={`${s.answerText} ${answer.length > 44 ? s.answerLong : ""}`}>{answer.length <= 44 && <span className={s.answerIs}>Right answer: </span>}{answer}</p>}
          {ex.why && ex.why !== answer && !(ex.kind === "stress" && ex.why.includes(ex.sentence)) && <p className={s.why}>{tidy(ex.why)}</p>}
          {ex.hindiAfter && <Hindi>{ex.hindiAfter}</Hindi>}
          {ex.more && !right && <a className={s.more} href={ex.more.href} target="_blank" rel="noopener">{ex.more.label}<Icon name="chevron" size={18} /><span className="sr"> (opens a new tab)</span></a>}
        </div>
        <Button data-next size="big" wide colour={right ? "gum" : "bottlebrush"} onClick={next}>{nextLabel}</Button>
      </div>
    </div>
  );
}
