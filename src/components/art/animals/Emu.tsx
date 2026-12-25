import type { Mood } from "../Animal";
import { Eyes, Mirror, Pose, Sign } from "./parts";

const SHAG = "#6f5a4e", SHAG_2 = "#8d7364", SKIN = "#6fa8cc", SKIN_2 = "#548db3", BILL = "#4b4a50", BILL_2 = "#6a686f";
const OPEN: Record<Mood, number> = { calm: 0, happy: 9, thinking: 0, oops: 4, wow: 11 };

export function Emu({ mood }: { mood: Mood }) {
  const open = OPEN[mood];
  return <>
    <path d="M8 120C6 104 18 94 34 92L30 100L42 91L42 99L52 90H70L78 99L79 91L90 100L87 92C104 95 115 106 112 120Z" fill={SHAG} />
    <path d="M20 120L26 106L32 120ZM40 120L46 104L53 120ZM66 120L73 104L80 120ZM88 120L95 106L101 120Z" fill={SHAG_2} />
    <Pose mood={mood} at={[60, 104]}>
      <path d="M44 100C50 88 48 70 46 56H74C72 70 70 88 76 100C66 106 54 106 44 100Z" fill={SKIN} />
      <path d="M41 101C45 95 47 90 47.5 84L55 92L60 84L65 92L72.5 84C73 90 75 95 79 101C68 110 52 110 41 101Z" fill={SHAG} />
      <Mirror><path d="M44 18L30 8L38 22L25 20L35 32L25 34L36 42ZM54 14L46 1L62 12Z" fill={SHAG} /></Mirror>
      <path d="M60 10C78 10 88 22 88 38C88 54 76 64 60 64C44 64 32 54 32 38C32 22 42 10 60 10Z" fill={SHAG} />
      <path d="M60 30C66 22 82 24 85 36C87 50 76 64 60 64C44 64 33 50 35 36C38 24 54 22 60 30Z" fill={SKIN} />
      {open > 0 && <path d={`M47 54C48 ${60 + open} 54 ${68 + open} 60 ${68 + open}S72 ${60 + open} 73 54Z`} fill={BILL_2} />}
      {open > 4 && <path d={`M51 57C52 ${59 + open} 56 ${64 + open} 60 ${64 + open}S68 ${59 + open} 69 57Z`} fill="#6b2230" />}
      <path d="M60 40C66 40 69 45 74 50C79 56 72 62 66 65C62 67.5 58 67.5 54 65C48 62 41 56 46 50C51 45 54 40 60 40Z" fill={BILL} />
      <path d="M55 51V54M65 51V54" stroke="#26262b" strokeWidth="3" strokeLinecap="round" />
      {open === 0 && <path d="M47 57C52 63 68 63 73 57" stroke="#9a98a0" strokeWidth="2.4" strokeLinecap="round" fill="none" />}
      <Eyes mood={mood} l={[44, 36]} r={[76, 36]} size={9} lid={SKIN_2} line={mood === "happy" ? "#2c2320" : "#f0d9b5"} iris="#f39a2d" />
    </Pose>
    <Sign mood={mood} at={[109, 16]} />
  </>;
}
