import type { Mood } from "../Animal";
import { Blush, Eyes, Mouth, Pose, Sign } from "./parts";

const QUILL = "#f0cf94", DARK = "#6b4c40", FACE = "#9b7260", FACE_2 = "#7d594a", SNOUT = "#54403a";
/** A fan of quills around (54, 78): `n` points between two angles, from radius `r0` out to `r`. */
function quills(n: number, from: number, to: number, r0: number, r: number, half: number) {
  const pt = (deg: number, d: number) => { const a = (deg * Math.PI) / 180; return `${(54 + Math.cos(a) * d).toFixed(1)} ${(78 - Math.sin(a) * d).toFixed(1)}`; };
  return Array.from({ length: n }, (_, i) => { const a = from + ((to - from) * i) / (n - 1); return `M${pt(a - half, r0)}L${pt(a, r + (i % 2 ? 0 : 5))}L${pt(a + half, r0)}Z`; }).join("");
}
const BACK = quills(15, 8, 204, 34, 56, 8), MID = quills(13, 20, 194, 34, 49, 8), FRONT = quills(10, 36, 186, 26, 38, 9);
const SNOUT_TURN: Record<Mood, number> = { calm: 0, happy: -8, thinking: -4, oops: 9, wow: -10 };

export function Echidna({ mood }: { mood: Mood }) {
  return <>
    <path d={BACK} fill={QUILL} />
    <path d="M12 86C10 58 28 40 54 40C80 40 98 58 97 86C96 106 80 116 54 116C28 116 14 106 12 86Z" fill={DARK} />
    <path d={MID} fill={DARK} /><path d={FRONT} fill={QUILL} />
    <path d="M14 112C15 103 29 101 33 109L35 118H13ZM70 112C71 103 85 101 89 109L91 118H69Z" fill={SNOUT} />
    <Pose mood={mood} at={[58, 96]} k={0.7}>
      <g transform={`rotate(${SNOUT_TURN[mood]} 68 90)`}>
        <path d="M66 70C82 74 98 84 112 91C119 95 117 103 109 103C96 103 80 106 66 106Z" fill={FACE} />
        <path d="M102 86.5L112 91C119 95 117 103 109 103L99 103.3C96 97 98 91 102 86.5Z" fill={SNOUT} /><path d="M107.5 93L110.5 94.5" stroke="#f0d2c0" strokeWidth="2.4" strokeLinecap="round" />
      </g>
      <path d="M30 84C30 67 42 57 57 57C73 57 84 68 84 83C84 99 72 109 57 109C41 109 30 99 30 84Z" fill={FACE} />
      <Mouth mood={mood} at={[68, 97]} w={13} line="#3f2a23" />
      <Blush l={[42, 94]} r={[86, 92]} rx={5} fill="#ffab97" />
      <Eyes mood={mood} l={[47, 79]} r={[71, 77]} size={8.8} rSize={8.2} lid={FACE_2} line={mood === "happy" ? "#fbe3c4" : "#3f2a23"} />
    </Pose>
    <Sign mood={mood} at={[108, 50]} />
  </>;
}
