"use client";
/** Two small charts drawn by hand: a line and columns. One measure and one axis each; every number is also in a table. */
import type { ReactNode } from "react";
import { useScrub } from "./useScrub";
import s from "./chart.module.css";

export interface Point { /** Full name for the reading and the table, e.g. "Fri 25 Dec". */ name: string; value: number }
interface Props { points: Point[]; unit: string; /** What the chart shows, for screen readers. */ label: string; /** A dashed line to compare with. */ mark?: { value: number; label: string }; format?: (n: number) => string; first: string; last: string }

/** Round steps for the axis: 1, 2 or 5 times a power of ten. */
function ticks(low: number, high: number, want = 3): number[] {
  const raw = Math.max(1, (high - low) / want), pow = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map((k) => k * pow).find((x) => x >= raw)!;
  const from = Math.floor(low / step) * step, out = [from];
  while (out.at(-1)! < high) out.push(out.at(-1)! + step);
  return out;
}
const say = (n: number) => n.toLocaleString("en-AU");

export function LineChart({ points, unit, label, mark, format = say, first, last }: Props) {
  const v = points.map((p) => p.value), all = mark ? [...v, mark.value] : v, min = Math.min(...all), max = Math.max(...all);
  // At least 40 points high, so a small change does not look like a cliff and a flat line still has a scale.
  const pad = Math.max(0, 40 - (max - min)) / 2, axis = ticks(Math.round(min - pad), Math.round(max + pad)), low = axis[0]!, high = axis.at(-1)!;
  const x = (i: number) => (i / (points.length - 1)) * 100, y = (n: number) => 100 - ((n - low) / (high - low)) * 100, line = v.map((n, i) => `${x(i)},${y(n)}`).join(" ");
  const { at, plot } = useScrub(points.length, "points"), i = at ?? points.length - 1;
  return (
    <Frame axis={axis} y={y} format={format} first={first} last={last} points={points} unit={unit} mark={mark}>
      <div className={s.plot} role="img" aria-label={label} {...plot}>
        <Grid axis={axis} y={y} />
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><polygon points={`0,100 ${line} 100,100`} className={s.area} /><polyline points={line} className={s.line} /></svg>
        {mark && <Mark y={y(mark.value)} label={mark.label} />}
        {at !== null && <span className={s.cross} style={{ left: `${x(i)}%` }} />}
        <span className={s.dot} style={{ left: `${x(i)}%`, top: `${y(v[i]!)}%` }} />
        {at !== null && <Tip x={x(i)} y={y(v[i]!)} strong={`${format(v[i]!)} ${unit}`} line={points[i]!.name} />}
      </div>
    </Frame>
  );
}

export function Columns({ points, unit, label, mark, format = say, first, last }: Props) {
  const v = points.map((p) => p.value), axis = ticks(0, Math.max(5, ...v, (mark?.value ?? 0) * 1.2)), high = axis.at(-1)!, y = (n: number) => 100 - (n / high) * 100, w = 100 / points.length;
  const { at, plot } = useScrub(points.length, "bands");
  return (
    <Frame axis={axis} y={y} format={format} first={first} last={last} points={points} unit={unit} mark={mark} bands>
      <div className={s.plot} role="img" aria-label={label} {...plot}>
        <Grid axis={axis} y={y} />
        {v.map((n, i) => <span key={i} className={s.col} data-on={at === i || undefined} style={{ left: `${i * w}%`, width: `${w}%` }}>{n > 0 && <i style={{ height: `${100 - y(n)}%` }} data-over={(mark && n >= mark.value) || undefined} />}</span>)}
        {mark && <Mark y={y(mark.value)} label={mark.label} />}
        {at !== null && <Tip x={(at + 0.5) * w} y={y(v[at]!)} strong={`${format(v[at]!)} ${unit}`} line={points[at]!.name} />}
      </div>
    </Frame>
  );
}

const Grid = ({ axis, y }: { axis: number[]; y: (n: number) => number }) => <>{axis.map((t) => <span key={t} className={s.grid} style={{ top: `${y(t)}%` }} aria-hidden />)}</>;
const Mark = ({ y, label }: { y: number; label: string }) => <span className={s.mark} style={{ top: `${y}%` }} aria-hidden><span>{label}</span></span>;
export const Tip = ({ x, y, strong, line }: { x: number; y: number; strong: string; line: string }) => <span className={s.tip} role="status" data-low={y < 34 || undefined} style={{ left: `clamp(62px, ${x}%, calc(100% - 62px))`, top: `${y}%` }}><strong>{strong}</strong>{line}</span>;

function Frame({ axis, y, format, first, last, points, unit, mark, bands, children }: { axis: number[]; y: (n: number) => number; format: (n: number) => string; first: string; last: string; points: Point[]; unit: string; mark?: Props["mark"]; bands?: boolean; children: ReactNode }) {
  return (
    <figure className={s.chart}>
      <div className={s.frame}>
        <div className={s.axis} aria-hidden>{axis.map((t) => <span key={t} style={{ top: `${y(t)}%` }}>{format(t)}</span>)}</div>
        {children}
      </div>
      <div className={s.ends} data-bands={bands} aria-hidden><span>{first}</span><span>{last}</span></div>
      <Numbers head={["Day", unit]} rows={points.map((p) => [p.name, format(p.value)])} note={mark && `Dashed line: ${mark.label.toLowerCase()}, ${format(mark.value)} ${unit}.`} />
    </figure>
  );
}
export function Numbers({ head, rows, note }: { head: string[]; rows: ReactNode[][]; note?: string }) {
  return <details className={s.numbers}><summary>Show the numbers</summary>{note && <p className="small muted">{note}</p>}<div className={s.scroll} tabIndex={0} role="group" aria-label="Table of numbers"><table><thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, k) => (k ? <td key={k}>{c}</td> : <th key={k} scope="row">{c}</th>))}</tr>)}</tbody></table></div></details>;
}
