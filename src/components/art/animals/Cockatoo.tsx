import type { Mood } from "../Animal";
import { Blush, Eyes, INK, Pose, Sign } from "./parts";

const WHITE = "#f8f6ee", SHADE = "#d5dddf", CREST = "#ffcb2f", CREST_2 = "#eda81a", BILL = "#4b4f57", BILL_2 = "#6d727b";
const OPEN: Record<Mood, number> = { calm: 0, happy: 13, thinking: 0, oops: 5, wow: 15 };
/** The crest shows the cockatoo's mood: folded back when calm, a full fan when excited. [first turn, step between feathers] */
const FAN: Record<Mood, [number, number]> = { calm: [-14, 8], happy: [-12, 19], thinking: [-10, 13], oops: [-22, 5], wow: [-12, 25] };

export function Cockatoo({ mood }: { mood: Mood }) {
  const open = OPEN[mood], [first, step] = FAN[mood];
  return <>
    <path d="M24 120C18 100 32 82 54 82C80 82 94 100 90 120Z" fill={WHITE} />
    <path d="M24 120C18 104 26 90 38 88C52 94 56 108 52 120Z" fill={SHADE} /><path d="M32 120C30 114 31 109 33 105M42 120C40 114 41 109 43 105" stroke="#b5c2c5" strokeWidth="3" strokeLinecap="round" fill="none" />
    <Pose mood={mood} at={[54, 90]}>
      {[0, 1, 2, 3].map((i) => <path key={i} d="M58 38C42 36 28 32 19 21C14 15 6 19 9 26C15 40 34 48 54 48Z" fill={i % 2 ? CREST_2 : CREST} transform={`rotate(${first + i * step} 56 42)`} />)}
      <path d="M20 62C20 42 35 29 55 29C76 29 90 42 90 60C90 80 77 92 55 92C33 92 20 80 20 62Z" fill={WHITE} />
      <path d="M20 62C20 52 23 45 29 39C27 58 34 78 55 92C33 92 20 80 20 62Z" fill={SHADE} />
      <path d="M66 73C70 82 79 86 86 82C90 78 90 75 88 71Z" fill={BILL_2} transform={`rotate(${open} 68 71)`} />
      {open > 8 && <path d="M73 74C79 71 87 73 89 79C85 83 77 82 73 74Z" fill="#f58a8f" />}
      <path d="M63 67C63 57 73 51 84 54C97 57 105 67 103 81C102 88 97 88 96 82C94 76 87 75 79 76C70 77 63 74 63 67Z" fill={BILL} transform={`rotate(${-open * 0.8} 67 69)`} />
      <path d="M76 60.5L80 61.5" stroke="#2c2f36" strokeWidth="2.8" strokeLinecap="round" transform={`rotate(${-open * 0.8} 67 69)`} />
      <Blush l={[42, 73]} r={[42, 73]} rx={4} fill="#ffc98a" />
      <Eyes mood={mood} l={[49, 57]} r={[75, 51]} size={9.5} rSize={8} lid={SHADE} line={INK} />
    </Pose>
    <Sign mood={mood} at={[108, 32]} />
  </>;
}
