"use client";
/** match: connect the pairs. A pair counts when it is right the first time. */
import { useEffect, useMemo, useRef, useState } from "react";
import { shuffle } from "@/engine/random";
import { playSound } from "@/lib/sfx";
import { Key, cx, type ViewProps } from "../parts";
import s from "../exercise.module.css";

type Pick = { side: "l" | "r"; i: number };
export function MatchView({ ex, commit, locked }: ViewProps<"match">) {
  const n = ex.pairs.length;
  const right = useMemo(() => shuffle(ex.pairs.map((_, i) => i)), [ex.pairs]);
  const [held, setHeld] = useState<Pick | null>(null);
  const [found, setFound] = useState<number[]>([]);
  const [shake, setShake] = useState<[number, number] | null>(null);
  const [said, setSaid] = useState("");
  const missed = useRef(new Set<number>()), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const tap = (p: Pick) => {
    if (locked || found.includes(p.i)) return;
    if (!held || held.side === p.side) { playSound("tap"); setShake(null); setHeld(held?.side === p.side && held.i === p.i ? null : p); return; }
    const l = p.side === "l" ? p.i : held.i, r = p.side === "r" ? p.i : held.i;
    setHeld(null);
    if (l === r) {
      const now = [...found, l];
      setFound(now); setSaid(`${ex.pairs[l]!.left} and ${ex.pairs[l]!.right}: a pair.`);
      if (now.length === n) commit((n - missed.current.size) / n); else playSound("right");
    } else {
      missed.current.add(l);
      setShake([l, r]); setSaid("Not a pair. Try again."); playSound("wrong");
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setShake(null), 600);
    }
  };
  const key = (side: "l" | "r", i: number) => {
    const done = locked || found.includes(i), no = found.indexOf(i) + 1, on = held?.side === side && held.i === i, bad = shake && (side === "l" ? shake[0] : shake[1]) === i;
    const slow = done && missed.current.has(i);
    return <Key key={`${side}${i}`} state={bad ? "wrong" : on ? "picked" : "idle"} aria-pressed={on} disabled={done} className={cx(done && s.matchDone)} onClick={() => tap({ side, i })}>{side === "l" ? ex.pairs[i]!.left : ex.pairs[i]!.right}{done && no > 0 && <span className={s.pairNo} style={{ [side === "l" ? "right" : "left"]: -4, ...(slow && { background: "var(--wattle)", color: "var(--wattle-on)" }) }}>{no}</span>}</Key>;
  };
  return (
    <div className={s.mid}>
      <div className={s.match}>{ex.pairs.map((_, row) => [key("l", row), key("r", right[row]!)])}</div>
      <p className="sr" role="status">{said}</p>
      <p className="center muted num">{found.length} of {n} pairs{missed.current.size > 0 && `, ${missed.current.size} took more than one try`}</p>
    </div>
  );
}
