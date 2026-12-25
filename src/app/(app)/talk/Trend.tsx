"use client";
/** Three small charts, one measure each: pace, fillers and score over the last talks. */
import { useState, type PointerEvent } from "react";
import { Card } from "@/components/ui";
import type { Talk } from "@/store/state";
import { dayName } from "./talks";
import s from "./trend.module.css";

const KEEP = 12;
export function Trend({ talks, now }: { talks: Talk[]; now: number }) {
  const spoken = talks.filter((t) => t.wpm > 0).slice(-KEEP), all = talks.slice(-KEEP);
  const voice = spoken.length >= 3;
  return (
    <Card className={s.trend}>
      <Line title="Score" list={all} value={(t) => t.overall} low={Math.max(0, Math.min(...all.map((t) => t.overall)) - 12)} high={Math.min(100, Math.max(...all.map((t) => t.overall)) + 12)} now={now} say={(first, last) => (last > first ? `Up ${last - first} since the first one here` : last < first ? `Down ${first - last} since the first one here` : "Steady")} />
      {voice && <Line title="Words a minute" list={spoken} value={(t) => t.wpm} low={60} high={200} band={[110, 150]} now={now} say={(_, last) => (last < 110 ? "A little slow. Clients follow 110 to 150" : last > 150 ? "A little fast. Clients follow 110 to 150" : "Easy to follow: between 110 and 150")} />}
      {voice && <Line title="Fillers a minute" list={spoken} value={(t) => Math.round(t.fillersPerMin * 10) / 10} low={0} high={Math.max(6, ...spoken.map((t) => t.fillersPerMin))} now={now} say={(first, last) => (last < first ? "Fewer than before" : last > first ? "More than before. Try Filler Free" : last === 0 ? "None heard" : "Steady. Fewer is better")} />}
    </Card>
  );
}

function Line({ title, list, value, low, high, band, now, say }: { title: string; list: Talk[]; value: (t: Talk) => number; low: number; high: number; /** The comfortable range. */ band?: [number, number]; now: number; say: (first: number, last: number) => string }) {
  const [at, setAt] = useState<number | null>(null);
  const xs = list.map(value), n = xs.length, x = (i: number) => (i / (n - 1)) * 100, y = (v: number) => 100 - (Math.min(high, Math.max(low, v)) - low) / (high - low) * 100;
  const i = at ?? n - 1, first = xs[0]!, last = xs[n - 1]!;
  const move = (e: PointerEvent<HTMLDivElement>) => { const b = e.currentTarget.getBoundingClientRect(); setAt(Math.min(n - 1, Math.max(0, Math.round(((e.clientX - b.left) / b.width) * (n - 1))))); };
  return (
    <figure className={s.fig}>
      <figcaption><span className={s.title}>{title}</span><strong>{xs[i]}</strong><span className={s.note}>{at === null ? say(first, last) : `${dayName(list[i]!.at, now)}: ${list[i]!.title}`}</span></figcaption>
      <div className={s.plot} role="img" aria-label={`${title}, last ${n} talks: from ${first} to ${last}`} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)}>
        {band && <span className={s.band} style={{ top: `${y(band[1])}%`, height: `${y(band[0]) - y(band[1])}%` }} />}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><polyline points={xs.map((v, k) => `${x(k)},${y(v)}`).join(" ")} fill="none" stroke="var(--lagoon)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>
        {at !== null && <span className={s.cross} style={{ left: `${x(i)}%` }} />}
        <span className={s.dot} style={{ left: `${x(i)}%`, top: `${y(xs[i]!)}%` }} />
      </div>
    </figure>
  );
}
