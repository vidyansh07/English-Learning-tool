"use client";
import { Chip } from "@/components/ui";
import type { ExamResult } from "@/store/state";
import { BANDS, bandOf, oneEach } from "./plan";
import s from "./exam.module.css";

const when = (t: number, year = false) => new Date(t).toLocaleDateString("en-AU", { day: "numeric", month: "short", ...(year ? { year: "numeric" } : {}) });

/** Past results: a small line, then the list with the exact numbers. */
export function History({ exams }: { exams: ExamResult[] }) {
  if (!exams.length) return null;
  const shown = exams.slice(-8), best = Math.max(...exams.map((e) => e.overall)), line = oneEach(exams).slice(-8), first = line[0]!, last = line.at(-1)!;
  const change = last.overall - first.overall;
  return (
    <section className="stack">
      <h2>Your results so far</h2>
      {line.length > 1 && <figure className={s.trend}><Trend exams={line} /><figcaption className="muted small">{change > 0 ? `Up ${change} points since ${when(first.at)}.` : change < 0 ? `Down ${-change} points since ${when(first.at)}. One test is one day, so look at the whole line.` : `The same score as on ${when(first.at)}.`}</figcaption></figure>}
      <ul className={s.past}>{[...shown].reverse().map((e) => {
        const kind = [e.written && "written", e.short && "short", e.ai && "checked by AI"].filter(Boolean).join(", ");
        return <li key={e.id}><strong className="num">{e.overall}</strong><span className="grow">{bandOf(e.overall, e.ai).name}<span className="muted small">{when(e.at, true)}{kind && ` (${kind})`}</span></span>{e.overall === best && <Chip colour="wattle" icon="star">Best</Chip>}</li>;
      })}</ul>
    </section>
  );
}

const W = 440, H = 200, L = 10, R = 104, TOP = 12, BOTTOM = 30;
function Trend({ exams }: { exams: ExamResult[] }) {
  const x = (i: number) => L + (i * (W - L - R)) / (exams.length - 1), low = Math.min(40, ...exams.map((e) => e.overall - 8)), y = (v: number) => TOP + ((100 - v) * (H - TOP - BOTTOM)) / (100 - low);
  const last = exams.at(-1)!, end = exams.length - 1;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Scores from oldest to newest: ${exams.map((e) => e.overall).join(", ")}`}>
      {BANDS.slice(1).map((b) => <g key={b.name}><line x1={L} x2={W - R} y1={y(b.from)} y2={y(b.from)} stroke="var(--line)" strokeWidth="1.5" /><text x={W - R + 10} y={y(b.from) + 5} className={s.axis}>{b.name}</text></g>)}
      <polyline points={exams.map((e, i) => `${x(i)},${y(e.overall)}`).join(" ")} fill="none" stroke="var(--lagoon)" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      {exams.map((e, i) => <circle key={e.id} cx={x(i)} cy={y(e.overall)} r={i === end ? 8 : 6} fill="var(--lagoon)" stroke="var(--card)" strokeWidth="3"><title>{`${when(e.at)}: ${e.overall}`}</title></circle>)}
      <text x={x(end)} y={y(last.overall) - 16} textAnchor="end" className={s.lastValue}>{last.overall}</text>
      <text x={L} y={H - 6} className={s.axis}>{when(exams[0]!.at)}</text><text x={x(end)} y={H - 6} textAnchor="end" className={s.axis}>{when(last.at)}</text>
    </svg>
  );
}
