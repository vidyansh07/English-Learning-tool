"use client";
/** Thirteen weeks of practice, one square a day. Touch a square, or use the arrow keys, to read it. */
import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { addDays, weekOf, type Day } from "@/engine/days";
import type { State } from "@/store/state";
import { dayTotal } from "@/store/state";
import { Numbers } from "./Chart";
import { dateName, mins, shortDate } from "./facts";
import { plural } from "./numbers";
import s from "./chart.module.css";

const WEEKS = 13;
export function HeatStrip({ data, today, goal }: { data: State; today: Day; goal: number }) {
  const start = addDays(weekOf(today), -7 * (WEEKS - 1)), [at, setAt] = useState<number | null>(null);
  const cells = Array.from({ length: WEEKS * 7 }, (_, i) => { const day = addDays(start, i); return { day, minutes: day > today ? null : mins(dayTotal(data, day).ms) }; }), end = cells.findIndex((c) => c.day === today), done = cells.filter((c) => c.minutes);
  const level = (m: number | null) => (m === null ? "x" : m === 0 ? 0 : m < goal / 2 ? 1 : m < goal ? 2 : m < goal * 2 ? 3 : 4), clamp = (i: number) => Math.min(end, Math.max(0, i));
  const move = (e: PointerEvent<HTMLDivElement>) => { const b = e.currentTarget.getBoundingClientRect(), col = Math.min(WEEKS - 1, Math.floor(((e.clientX - b.left) / b.width) * WEEKS)), row = Math.min(6, Math.floor(((e.clientY - b.top) / b.height) * 7)); setAt(clamp(Math.max(0, col) * 7 + Math.max(0, row))); };
  const key = (e: KeyboardEvent) => { const step = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[e.key]; if (step) { e.preventDefault(); setAt((i) => clamp(i === null ? end : i + step)); } };
  const c = at === null ? null : cells[at]!;
  return (
    <figure>
      <div className={s.heat} role="img" tabIndex={0} aria-label={`Calendar of ${WEEKS} weeks. You practised on ${plural(done.length, "day")}.`} onPointerMove={move} onPointerDown={move} onPointerLeave={(e) => { if (e.pointerType === "mouse") setAt(null); }} onKeyDown={key} onBlur={() => setAt(null)}>
        {cells.map((x, i) => <i key={x.day} data-l={level(x.minutes)} data-on={at === i || undefined} />)}
      </div>
      <div className={s.months} aria-hidden><span>{shortDate(start)}</span><span>Today</span></div>
      <p className={s.read} role="status">{c ? <>{dateName(c.day)}: {c.minutes ? plural(c.minutes, "minute") : "no practice"}</> : <span className={s.scale} aria-hidden><span>None</span>{[0, 1, 2, 3, 4].map((l) => <i key={l} data-l={l} />)}<span>{goal * 2} min or more</span></span>}</p>
      {done.length > 0 && <Numbers head={["Day", "minutes"]} rows={[...done].reverse().map((x) => [dateName(x.day), x.minutes])} />}
    </figure>
  );
}
