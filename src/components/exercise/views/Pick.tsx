"use client";
/** choice, gap and multi: pick what fits. */
import { useState, type ReactNode } from "react";
import { Button, Hindi, Icon, SayButton } from "@/components/ui";
import { Gap, Key, cx, showOption, useKeys, useNumberKeys, type KeyState, type ViewProps } from "../parts";
import s from "../exercise.module.css";

const stateOf = (o: string, picked: string | null, answer: string, locked: boolean): KeyState => (!locked ? (o === picked ? "picked" : "idle") : o === answer ? "right" : o === picked ? "wrong" : "dim");

/** Options as keys. Short ones share a row, long ones get their own, two spoken lines look like speech. */
function Options({ options, picked, answer, locked, onPick }: { options: string[]; picked: string | null; answer: string; locked: boolean; onPick: (o: string) => void }) {
  useNumberKeys(options.length, (i) => onPick(options[i]!), !locked);
  const longest = Math.max(...options.map((o) => showOption(o).length));
  const tiny = longest <= 7 && options.length <= 4, short = longest <= 18;
  const grid = tiny ? { 2: s.two, 3: s.three, 4: s.four }[options.length] : short ? s.two : undefined;
  const shape = grid ? undefined : options.length === 2 ? "line" : "row";
  return <div className={cx(s.keys, grid)} role="group" aria-label="Answers">{options.map((o, i) => <Key key={o} n={i + 1} shape={shape} state={stateOf(o, picked, answer, locked)} disabled={locked} className={o === "–" ? s.nothingKey : undefined} onClick={() => onPick(o)}>{showOption(o)}</Key>)}</div>;
}

/** The question: one big word, or a sentence with the phrase from the task marked. */
function Question({ text, prompt, hindi, picked, answer, locked }: { text: string; prompt: string; hindi?: string; picked: string | null; answer: string; locked: boolean }) {
  if (text.length <= 34 && !/[.!?…]$/.test(text)) return <div className={s.hero}><p className={cx(s.heroWord, text.length > 13 && s.heroMid)}>{text}</p><div className="row" style={{ gap: 4 }}>{hindi && <Hindi>{hindi}</Hindi>}<SayButton text={text} /></div></div>;
  const weak = prompt.match(/"(.+?)"/)?.[1], at = weak ? text.toLowerCase().indexOf(weak.toLowerCase()) : -1, blank = text.indexOf("___");
  let body: ReactNode = text;
  if (at >= 0 && weak) body = <>{text.slice(0, at)}<mark className={s.weak}>{text.slice(at, at + weak.length)}</mark>{text.slice(at + weak.length)}</>;
  else if (blank >= 0) body = <>{text.slice(0, blank)}<Gap value={picked} answer={answer} locked={locked} right={picked === answer} />{text.slice(blank).replace(/^_+/, "")}</>;
  return <div className={s.paper}><p className={cx(s.sentence, text.length > 90 && s.sentenceLong)}>{body}</p>{hindi && <div style={{ marginTop: 6 }}><Hindi>{hindi}</Hindi></div>}</div>;
}

export function ChoiceView({ ex, commit, locked }: ViewProps<"choice">) {
  const [picked, setPicked] = useState<string | null>(null);
  const pick = (o: string) => { if (locked) return; setPicked(o); commit(o === ex.answer ? 1 : 0, o); };
  return <><div className={s.mid}><Question text={ex.question} prompt={ex.prompt} hindi={ex.hindi} picked={picked} answer={ex.answer} locked={locked} /></div><div className={s.low}><Options options={ex.options} picked={picked} answer={ex.answer} locked={locked} onPick={pick} /></div></>;
}

export function GapView({ ex, commit, locked }: ViewProps<"gap">) {
  const [picked, setPicked] = useState<string | null>(null);
  const pick = (o: string) => { if (locked) return; setPicked(o); commit(o === ex.answer ? 1 : 0, o); };
  return (
    <>
      <div className={s.mid}><div className={s.paper}><p className={s.sentence}>{ex.before}<Gap value={picked} answer={ex.answer} locked={locked} right={picked === ex.answer} active />{ex.after}</p></div></div>
      <div className={s.low}><Options options={ex.options} picked={picked} answer={ex.answer} locked={locked} onPick={pick} /></div>
    </>
  );
}

export function MultiView({ ex, commit, locked }: ViewProps<"multi">) {
  const [on, setOn] = useState<string[]>([]);
  const need = ex.answers.length;
  const toggle = (o: string) => { if (!locked) setOn((x) => (x.includes(o) ? x.filter((y) => y !== o) : [...x, o])); };
  const check = () => { if (!on.length) return; const hits = on.filter((o) => ex.answers.includes(o)).length; commit(Math.max(0, (hits - (on.length - hits)) / need), on.join(", ")); };
  useNumberKeys(ex.options.length, (i) => toggle(ex.options[i]!), !locked);
  // Enter also presses a focused option, so it only checks when the pick is complete or nothing is focused.
  useKeys((e) => { if (e.key === "Enter" && (on.length === need || document.activeElement === document.body)) { e.preventDefault(); check(); } }, !locked && on.length > 0);
  const state = (o: string): KeyState => (!locked ? (on.includes(o) ? "picked" : "idle") : ex.answers.includes(o) ? (on.includes(o) ? "right" : "missed") : on.includes(o) ? "wrong" : "dim");
  return (
    <>
      <div className={s.mid}><div className={s.hero}><p className={cx(s.heroWord, ex.question.length > 13 && s.heroMid)}>{ex.question}</p><SayButton text={ex.question} /></div></div>
      <div className={s.low}>
        <div className={s.multi}>{ex.options.map((o) => { const st = state(o); return <button key={o} type="button" className={cx(s.word, st !== "idle" && s[st])} aria-pressed={on.includes(o)} disabled={locked} onClick={() => toggle(o)}>{(st === "right" || st === "wrong") && <Icon name={st === "right" ? "check" : "x"} size={18} />}{o}{st === "missed" && <span className="small">(missed)</span>}</button>; })}</div>
        {!locked && <div className={cx(s.dock, on.length < need && s.loose)}><p className="center muted small num" aria-live="polite">{on.length} of {need} picked</p><Button size="big" wide disabled={!on.length} onClick={check}>Check</Button></div>}
      </div>
    </>
  );
}
