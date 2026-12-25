"use client";
import { useMemo } from "react";
import { runs, steps, type PitchFrame } from "./pitch";
import s from "./melody.module.css";

const W = 640, H = 290, TOP = 18, LEFT = 14, RIGHT = 14, STRIP = 34;
const plot = H - TOP - 14;

export interface ChartProps {
  /** Cleaned track of this recording. */
  track: PitchFrame[];
  /** The recording before, drawn faintly. */
  before?: PitchFrame[] | null;
  shape: [number, number][];
  running: boolean;
  seconds: number;
  /** Playback position in seconds. */
  cursor: number | null;
  label: string;
}
const middle = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 1;
const span = (t: PitchFrame[]) => { const v = t.filter((f) => f.hz !== null); return v.length ? ([v[0]!.t, v.at(-1)!.t] as const) : null; };

/** The learner's pitch over time, the shape to aim for, and loudness below on the same clock. */
export function MelodyChart({ track, before, shape, running, seconds, cursor, label }: ChartProps) {
  const voiced = span(track);
  // While recording, time runs left to right over at least three seconds. Afterwards the line fills the width.
  const [from, to] = running ? [0, Math.max(3, seconds + 0.3)] : voiced ? [Math.max(0, voiced[0] - 0.15), voiced[1] + 0.2] : [0, 3];
  const x = (t: number) => LEFT + ((t - from) / (to - from)) * (W - LEFT - RIGHT);
  const mine = useMemo(() => lines(track), [track]);
  const ghost = useMemo(() => (before ? lines(before) : null), [before]);
  const reach = Math.max(6, Math.min(12, Math.max(...[...mine, ...(ghost ?? [])].flat().map((p) => Math.abs(p.y)), 0) + 0.5));
  const y = (st: number) => TOP + plot / 2 - (Math.max(-reach, Math.min(reach, st)) / reach) * (plot / 2 - 6);
  const aimX = (p: number) => (voiced && !running ? x(voiced[0] + p * (voiced[1] - voiced[0])) : LEFT + 10 + p * (W - LEFT - RIGHT - 20));
  const aim = curve(shape.map(([p, v]) => [aimX(p), y((v - 0.5) * 10)]));
  const gs = before ? span(before) : null, ghostX = (t: number) => (gs && voiced ? x(voiced[0] + ((t - gs[0]) / Math.max(0.1, gs[1] - gs[0])) * (voiced[1] - voiced[0])) : 0);
  const last = mine.at(-1)?.at(-1);
  const bars = useMemo(() => loudBars(track, from, to), [track, from, to]);

  return (
    <div className={s.chart}>
      <span className={s.high} aria-hidden="true">high voice</span><span className={s.low} aria-hidden="true">low voice</span>
      <svg viewBox={`0 0 ${W} ${H + STRIP + 10}`} role="img" aria-label={label}>
        <rect x="0" y="0" width={W} height={H} rx="22" className={s.field} />
        {[-1, 0, 1].map((k) => <path key={k} d={`M${LEFT} ${y(k * reach * 0.62)} H${W - RIGHT}`} className={k ? s.grid : s.mid} />)}
        <path d={aim} className={s.aim} />
        {ghost && !running && voiced && ghost.map((r, i) => <path key={i} d={poly(r.map((p) => [ghostX(p.t), y(p.y)]))} className={s.ghost} />)}
        {mine.map((r, i) => <path key={i} d={poly(r.map((p) => [x(p.t), y(p.y)]))} className={s.mine} />)}
        {last && <circle cx={x(last.t)} cy={y(last.y)} r="11" className={s.dot} />}
        {bars.map((b, i) => <rect key={i} x={LEFT + (i / bars.length) * (W - LEFT - RIGHT) + 1.5} width={(W - LEFT - RIGHT) / bars.length - 3} y={H + 10 + (STRIP - 4) * (1 - b)} height={Math.max(3, (STRIP - 4) * b)} rx="3" className={s.loud} />)}
        {cursor !== null && cursor >= from && cursor <= to && <path d={`M${x(cursor)} 6 V${H + STRIP + 6}`} className={s.cursor} />}
      </svg>
    </div>
  );
}

/** Voice stretches as semitones around the speaker's own middle, so high and low voices look alike. */
function lines(track: PitchFrame[]): { t: number; y: number }[][] {
  const v = track.filter((f) => f.hz !== null);
  if (!v.length) return [];
  const home = middle(v.map((f) => f.hz!));
  return runs(track, 0.09).map((r) => r.map((f) => ({ t: f.t, y: steps(f.hz!, home) })));
}
const poly = (pts: number[][]) => (pts.length === 1 ? `M${pts[0]![0]} ${pts[0]![1]} h0.1` : pts.map(([a, b], i) => `${i ? "L" : "M"}${a!.toFixed(1)} ${b!.toFixed(1)}`).join(" "));
const curve = (pts: number[][]) => pts.map(([px, py], i) => { if (!i) return `M${px!.toFixed(1)} ${py!.toFixed(1)}`; const [qx, qy] = pts[i - 1]!, m = (qx! + px!) / 2; return `C ${m.toFixed(1)} ${qy!.toFixed(1)} ${m.toFixed(1)} ${py!.toFixed(1)} ${px!.toFixed(1)} ${py!.toFixed(1)}`; }).join(" ");
function loudBars(track: PitchFrame[], from: number, to: number, n = 56): number[] {
  const out = new Array<number>(n).fill(0), top = Math.max(0.02, ...track.map((f) => f.loud));
  for (const f of track) { const i = Math.floor(((f.t - from) / (to - from)) * n); if (i >= 0 && i < n) out[i] = Math.max(out[i]!, Math.sqrt(f.loud / top)); }
  return out;
}
