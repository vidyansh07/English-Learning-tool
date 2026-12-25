/** Shared face parts. Every animal uses the same eyes, brows and mouth, so five moods read the same way on all of them. */
import type { ReactNode } from "react";
import type { Mood } from "../Animal";
import css from "./animal.module.css";

export type Pt = [x: number, y: number];
export const INK = "#1f2d33";
const MOUTH = "#6b2230", TONGUE = "#f58a8f";

/** How the head sits in each mood: [turn in degrees, move down]. */
const POSE: Record<Mood, [number, number]> = { calm: [0, 0], happy: [-5, -1], thinking: [7, 0], oops: [-7, 2], wow: [0, -2] };
export function Pose({ mood, at = [60, 88], k = 1, children }: { mood: Mood; /** Neck: the point the head turns around. */ at?: Pt; /** Less than 1 for big heads that would leave the frame. */ k?: number; children: ReactNode }) {
  const [turn, down] = POSE[mood];
  return <g className={css.pose} style={{ transform: `translateY(${down}px) rotate(${turn * k}deg)`, transformOrigin: `${at[0]}px ${at[1]}px` }}>{children}</g>;
}

interface EyesProps {
  mood: Mood;
  l: Pt; r: Pt;
  /** Radius of the left eye; `rSize` when the right eye is further away. */
  size?: number; rSize?: number;
  /** Colour of the eyelids: the fur or feathers around the eye. */
  lid: string;
  /** Colour of the brows and of the closed, smiling eyes. Must stand out on the face. */
  line?: string;
  /** Coloured ring for animals with strong eye colours. */
  iris?: string;
}
const LOOK: Record<Mood, Pt> = { calm: [0.14, 0.04], happy: [0, 0], thinking: [0.3, -0.34], oops: [-0.32, 0.22], wow: [0.05, 0] };

function Eye({ mood, at: [x, y], size: s, side, lid, line, iris }: { mood: Mood; at: Pt; size: number; side: -1 | 1; lid: string; line: string; iris?: string }) {
  if (mood === "happy") return <path d={`M${-s * 0.95} ${s * 0.42}Q0 ${-s * 1.35} ${s * 0.95} ${s * 0.42}`} transform={`translate(${x} ${y})`} fill="none" stroke={line} strokeWidth={s * 0.42} strokeLinecap="round" />;
  const R = mood === "wow" ? s * 1.16 : mood === "oops" ? s * 1.05 : s, [dx, dy] = LOOK[mood], p = R * (mood === "wow" ? 0.46 : mood === "oops" ? 0.54 : 0.64);
  // Eyelid height: 1 = open. Thinking half-closes one eye.
  const open = mood === "calm" ? 0.8 : mood === "thinking" ? (side < 0 ? 0.55 : 0.9) : 1;
  const lx = R * 1.06 * Math.sqrt(1 - open * open);
  return (
    <g transform={`translate(${x} ${y})`}><g className={css.eye}>
      <circle r={R} fill="#fff" />
      {iris && <circle cx={dx * R * 0.8} cy={dy * R * 0.8} r={R * 0.78} fill={iris} />}
      <circle cx={dx * R} cy={dy * R} r={iris ? p * 0.82 : p} fill={INK} />
      <circle cx={dx * R - p * 0.34} cy={dy * R - p * 0.38} r={p * 0.32} fill="#fff" />
      {open < 1 && <path d={`M${-lx} ${-open * R * 1.06}A${R * 1.06} ${R * 1.06} 0 0 1 ${lx} ${-open * R * 1.06}Z`} fill={lid} />}
    </g></g>
  );
}
function Brow({ mood, at: [x, y], size: s, side, line }: { mood: Mood; at: Pt; size: number; side: -1 | 1; line: string }) {
  if (mood === "calm" || mood === "happy") return null;
  const [lift, turn, bend] = mood === "wow" ? [1.86, 6 * side, 0.5] : mood === "oops" ? [1.62, 20 * side, 0.18] : side < 0 ? [1.2, -3, 0.2] : [1.72, 7, 0.6];
  return <path d={`M${-s * 0.78} 0Q0 ${-s * bend * 1.3} ${s * 0.78} 0`} transform={`translate(${x} ${y - s * lift}) rotate(${turn})`} fill="none" stroke={line} strokeWidth={s * 0.4} strokeLinecap="round" />;
}
export function Eyes({ mood, l, r, size = 9, rSize = size, lid, line = INK, iris }: EyesProps) {
  return <>
    <Eye mood={mood} at={l} size={size} side={-1} lid={lid} line={line} iris={iris} /><Eye mood={mood} at={r} size={rSize} side={1} lid={lid} line={line} iris={iris} />
    <Brow mood={mood} at={l} size={size} side={-1} line={line} /><Brow mood={mood} at={r} size={rSize} side={1} line={line} />
  </>;
}

/** Mouth for animals without a beak. `at` is the middle of the closed lips. */
export function Mouth({ mood, at: [x, y], w = 18, line = INK }: { mood: Mood; at: Pt; w?: number; line?: string }) {
  const stroke = { fill: "none", stroke: line, strokeWidth: 2.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const t = `translate(${x} ${y})`;
  if (mood === "happy") return <g transform={t}><path d={`M${-w * 0.56} ${-w * 0.06}Q0 ${w * 0.1} ${w * 0.56} ${-w * 0.06}C${w * 0.56} ${w * 0.4} ${w * 0.3} ${w * 0.66} 0 ${w * 0.66}S${-w * 0.56} ${w * 0.4} ${-w * 0.56} ${-w * 0.06}Z`} fill={MOUTH} /><path d={`M${-w * 0.36} ${w * 0.42}Q0 ${w * 0.12} ${w * 0.36} ${w * 0.42}Q${w * 0.2} ${w * 0.62} 0 ${w * 0.62}T${-w * 0.36} ${w * 0.42}Z`} fill={TONGUE} /></g>;
  if (mood === "wow") return <g transform={t}><ellipse cy={w * 0.24} rx={w * 0.27} ry={w * 0.35} fill={MOUTH} /><ellipse cy={w * 0.42} rx={w * 0.16} ry={w * 0.13} fill={TONGUE} /></g>;
  if (mood === "thinking") return <path d={`M${-w * 0.28} ${w * 0.16}Q${w * 0.1} ${w * 0.16} ${w * 0.36} ${-w * 0.04}`} transform={t} {...stroke} />;
  if (mood === "oops") return <path d={`M${-w * 0.46} ${w * 0.2}q${w * 0.155} ${-w * 0.26} ${w * 0.31} 0t${w * 0.31} 0t${w * 0.31} 0`} transform={t} {...stroke} />;
  return <path d={`M${-w * 0.48} 0Q0 ${w * 0.5} ${w * 0.48} 0`} transform={t} {...stroke} />;
}

/** The small sign beside the head: thought dots, a drop of sweat, or surprise lines. `at` is the free spot at the upper right of the head. */
export function Sign({ mood, at: [x, y], spark = "#f5a91c" }: { mood: Mood; at: Pt; /** Colour of the surprise lines. */ spark?: string }) {
  if (mood === "calm" || mood === "happy") return null;
  return (
    <g transform={`translate(${x} ${y})`}><g key={mood} className={css.prop}>
      {mood === "thinking" && <g fill="#4db7bf"><circle cx="-6" cy="9" r="2.4" /><circle cx="-1" cy="2" r="3.4" /><circle cx="6" cy="-7" r="5" /></g>}
      {mood === "oops" && <path d="M0 -10C5 -3 7.5 1 7.5 5A7.5 7.5 0 0 1 -7.5 5C-7.5 1 -5 -3 0 -10Z" fill="#5fc0ea" />}
      {mood === "wow" && <path d="M-7 -1L-9 -9M0 3L6 -7M4 10L13 7" fill="none" stroke={spark} strokeWidth="3.6" strokeLinecap="round" />}
    </g></g>
  );
}
export function Blush({ l, r, rx = 5.5, fill = "#f2907f" }: { l: Pt; r: Pt; rx?: number; fill?: string }) {
  return <g fill={fill} opacity="0.55"><ellipse cx={l[0]} cy={l[1]} rx={rx} ry={rx * 0.66} /><ellipse cx={r[0]} cy={r[1]} rx={rx} ry={rx * 0.66} /></g>;
}
/** The same drawing on the other side. `x` is the mirror line. */
export function Mirror({ x = 60, children }: { x?: number; children: ReactNode }) {
  return <>{children}<g transform={`matrix(-1 0 0 1 ${x * 2} 0)`}>{children}</g></>;
}
