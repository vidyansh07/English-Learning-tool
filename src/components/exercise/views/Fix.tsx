"use client";
/** fix: one mistake is hiding; tap it. A missing word cannot be tapped, so there both neighbours of the gap are right. */
import { useMemo, useState } from "react";
import type { ExerciseOf } from "@/engine/types";
import { cx, useNumberKeys, type ViewProps } from "../parts";
import s from "../exercise.module.css";

const flat = (x: string) => x.replace(/\s+/g, " ").replace(/\s+([,.!?])/g, "$1").trim();
/** Where the wrong part really is: the occurrence that turns `wrong` into `right` when it is replaced. */
export function findSlip(wrong: string, right: string, bad: string, good: string): [number, number] {
  let first = -1;
  for (let i = wrong.indexOf(bad); i >= 0; i = wrong.indexOf(bad, i + 1)) {
    if (first < 0) first = i;
    if (flat(wrong.slice(0, i) + good + wrong.slice(i + bad.length)) === flat(right)) return [i, i + bad.length];
  }
  return first < 0 ? [0, wrong.length] : [first, first + bad.length];
}

/** The word that is missing, and where it belongs in the wrong sentence. Null when a word has to be changed instead. */
export function missingWord({ wrong, right, badPart, goodPart }: Pick<ExerciseOf<"fix">, "wrong" | "right" | "badPart" | "goodPart">): { at: number; word: string } | null {
  const bad = [...badPart.matchAll(/\S+/g)], good = goodPart.trim().split(/\s+/), extra = good.length - bad.length;
  if (!bad.length || extra < 1) return null;
  const same = (i: number, k: number) => bad[i]![0].toLowerCase() === good[k]!.toLowerCase();
  const gap = Array.from({ length: bad.length + 1 }, (_, i) => i).find((i) => bad.every((_, k) => same(k, k < i ? k : k + extra)));
  if (gap === undefined) return null;
  const [from, to] = findSlip(wrong, right, badPart, goodPart);
  return { at: gap < bad.length ? from + bad[gap]!.index : to, word: good.slice(gap, gap + extra).join(" ") };
}

export function FixView({ ex, commit, locked }: ViewProps<"fix">) {
  const [from, to] = useMemo(() => findSlip(ex.wrong, ex.right, ex.badPart, ex.goodPart), [ex]);
  const words = useMemo(() => [...ex.wrong.matchAll(/\S+/g)].map((m) => ({ text: m[0], at: m.index, end: m.index + m[0].length })), [ex.wrong]);
  const gap = useMemo(() => missingWord(ex), [ex]);
  const [tapped, setTapped] = useState<number | null>(null);
  const hit = (i: number) => { const w = words[i]!, after = words[i + 1]; return (w.at < to && w.end > from) || (gap !== null && (w.at === gap.at || (w.end <= gap.at && (!after || after.at >= gap.at)))); };
  const tap = (i: number) => { setTapped(i); commit(hit(i) ? 1 : 0, words[i]!.text); };
  useNumberKeys(Math.min(9, words.length), tap, !locked);
  if (!locked) return <div className={s.mid}><div className={s.paper}><div className={s.fixLine} role="group" aria-label="Sentence with one mistake">{words.map((w, i) => <button key={i} type="button" className={s.token} onClick={() => tap(i)}>{w.text}</button>)}</div></div></div>;
  const miss = tapped !== null && !hit(tapped) ? words[tapped]! : null;
  /** The untouched text, with the learner's wrong tap underlined. */
  const piece = (a: number, b: number) => (miss && miss.at >= a && miss.end <= b ? <>{ex.wrong.slice(a, miss.at)}<span className={s.slipPick}>{miss.text}</span><span className="sr"> (you tapped this)</span>{ex.wrong.slice(miss.end, b)}</> : ex.wrong.slice(a, b));
  // Nothing was wrong with the words around a gap, so only the new word is marked.
  const mended = gap && flat(`${ex.wrong.slice(0, gap.at)} ${gap.word} ${ex.wrong.slice(gap.at)}`) === flat(ex.right) ? <>{piece(0, gap.at)}<ins>{gap.word}</ins> {piece(gap.at, ex.wrong.length)}</> : <>{piece(0, from)}<del>{ex.wrong.slice(from, to)}</del>{ex.goodPart.trim() && <ins>{ex.goodPart}</ins>}{piece(to, ex.wrong.length)}</>;
  return <div className={s.mid}><div className={s.paper}><p className={cx(s.sentence, s.fixed)}>{mended}</p>{miss && <p className="muted" style={{ marginTop: 10 }}>You tapped &quot;{miss.text.replace(/[.,!?]$/, "")}&quot;. That part is fine.</p>}</div></div>;
}
