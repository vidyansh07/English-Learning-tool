"use client";
/** order and ladder: tap things into the right order. Tap again to take one back. */
import { useMemo, useState } from "react";
import { Button, Icon } from "@/components/ui";
import { scramble } from "@/engine/random";
import { cx, useKeys, useNumberKeys, type ViewProps } from "../parts";
import s from "../exercise.module.css";

/** Tapped items by index, so the same word can appear twice. */
function usePlaces(count: number, locked: boolean, onCheck: (places: number[]) => void) {
  const [places, setPlaces] = useState<number[]>([]);
  const full = places.length === count;
  const add = (i: number) => { if (!locked) setPlaces((p) => (p.includes(i) ? p : [...p, i])); };
  const remove = (i: number) => { if (!locked) setPlaces((p) => p.filter((x) => x !== i)); };
  const check = () => { if (full) onCheck(places); };
  useKeys((e) => {
    if (e.key === "Enter" && full) { e.preventDefault(); check(); }
    else if (e.key === "Backspace" && places.length) { e.preventDefault(); remove(places.at(-1)!); }
  }, !locked);
  return { places, full, add, remove, check };
}

export function OrderView({ ex, commit, locked }: ViewProps<"order">) {
  const target = useMemo(() => ex.sentence.replace(/[.!?]$/, "").split(/\s+/), [ex.sentence]);
  const end = ex.sentence.match(/[.!?]$/)?.[0] ?? "";
  const { places, full, add, remove, check } = usePlaces(ex.words.length, locked, (p) => {
    const built = p.map((i) => ex.words[i]!), hits = built.filter((w, k) => w === target[k]).length;
    commit(hits === target.length ? 1 : (hits / target.length) * 0.7, `${built.join(" ")}${end}`);
  });
  return (
    <>
      <div className={s.mid}>
        <div className={cx(s.tray, full && s.trayDone)} aria-label="Your sentence" role="group">
          {!places.length && <p className={s.trayHint}>{locked ? "" : "Tap the words in order."}</p>}
          {places.map((i, k) => { const ok = ex.words[i] === target[k]; return <button key={i} type="button" className={cx(s.word, s.placed, locked && (ok ? s.isRight : s.isWrong))} disabled={locked} aria-label={locked ? `${ex.words[i]}, ${ok ? "right place" : "wrong place"}` : `${ex.words[i]}, take back`} onClick={() => remove(i)}>{ex.words[i]}</button>; })}
          {full && end && <span className={s.sentence} aria-hidden="true">{end}</span>}
        </div>
      </div>
      {!locked && <div className={s.low}>
        <div className={s.bank}>{ex.words.map((w, i) => <button key={i} type="button" className={cx(s.word, places.includes(i) && s.ghost)} tabIndex={places.includes(i) ? -1 : undefined} aria-hidden={places.includes(i) || undefined} onClick={() => add(i)}>{w}</button>)}</div>
        <div className={cx(s.dock, !full && s.loose)}><Button size="big" wide disabled={!full} onClick={check}>Check</Button></div>
      </div>}
    </>
  );
}

export function LadderView({ ex, commit, locked }: ViewProps<"ladder">) {
  const shown = useMemo(() => scramble(ex.steps.map((_, i) => i)), [ex.steps]); // order on screen, as indexes into the right order
  const words = ex.card.endsWith(":ladder"), n = ex.steps.length;
  const { places, full, add, remove, check } = usePlaces(n, locked, (p) => {
    const inOrder = p.filter((x, k) => k > 0 && x > p[k - 1]!).length;
    commit(p.every((x, k) => x === k) ? 1 : (inOrder / (n - 1)) * 0.7, p.map((i) => ex.steps[i]).join(", "));
  });
  const left = shown.filter((i) => !places.includes(i));
  useNumberKeys(left.length, (i) => add(left[i]!), !locked);
  const mark = (k: number) => locked && places[k] !== undefined && (places[k] === k ? s.isRight : s.isWrong);
  const label = (k: number) => { const i = places[k]; return i === undefined ? `Step ${k + 1}, empty` : locked ? `Step ${k + 1}: ${ex.steps[k]}${i === k ? ", right" : `, you put ${ex.steps[i]}`}` : `Step ${k + 1}: ${ex.steps[i]}, take back`; };
  /** After the check, a wrong place shows what belongs there, with the learner's pick crossed out. */
  const text = (k: number) => { const i = places[k]; return locked && i !== k ? <>{ex.steps[k]}{i !== undefined && <del className={s.was}>{ex.steps[i]}</del>}</> : i !== undefined && ex.steps[i]; };
  const flag = (k: number) => locked && places[k] !== undefined && <Icon name={places[k] === k ? "check" : "x"} size={18} />;
  return (
    <>
      <div className={s.mid}>
        {words
          ? <><div className={s.stairs}>{ex.steps.map((_, k) => { const i = places[k]; return <button key={k} type="button" className={cx(s.stair, i !== undefined && s.stairFull, mark(k))} style={{ height: `${46 + (54 * (k + 1)) / n}%`, minHeight: 84 + k * (120 / n) }} disabled={locked || i === undefined} aria-label={label(k)} onClick={() => remove(i!)}>{flag(k) || <span className={s.stepNo}>{k + 1}</span>}{(locked || i !== undefined) && <span lang="en">{text(k)}</span>}</button>; })}</div><div className={s.stairEnds} aria-hidden="true"><span>Weakest</span><span>Strongest</span></div></>
          : <div className={s.plan}>{ex.steps.map((_, k) => { const i = places[k]; return <button key={k} type="button" className={cx(s.planSlot, i !== undefined && s.planFull, mark(k))} disabled={locked || i === undefined} aria-label={label(k)} onClick={() => remove(i!)}><span className={s.stepNo}>{k + 1}</span><span className="grow">{text(k)}</span>{flag(k)}</button>; })}</div>}
      </div>
      {!locked && <div className={s.low}>
        <div className={s.bank}>{shown.map((i) => <button key={i} type="button" className={cx(s.word, places.includes(i) && s.ghost)} tabIndex={places.includes(i) ? -1 : undefined} aria-hidden={places.includes(i) || undefined} onClick={() => add(i)}>{ex.steps[i]}</button>)}</div>
        <div className={cx(s.dock, !full && s.loose)}><Button size="big" wide disabled={!full} onClick={check}>Check</Button></div>
      </div>}
    </>
  );
}
