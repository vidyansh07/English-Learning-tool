import type { Mood } from "../Animal";
import { Blush, Eyes, INK, Mirror, Pose, Sign } from "./parts";

const BLUE = "#5686b3", BLUE_2 = "#416c95", WHITE = "#f7f5ee", BILL = "#3d4752", FEET = "#f0a08c";
const OPEN: Record<Mood, number> = { calm: 0, happy: 8, thinking: 0, oops: 3, wow: 9 };
const FLIPPERS: Record<Mood, number> = { calm: 8, happy: 58, thinking: 4, oops: 22, wow: 40 };

export function Penguin({ mood }: { mood: Mood }) {
  const open = OPEN[mood];
  return <>
    <Mirror><path d="M34 117C34 111 42 109 49 110C55 111 58 114 57 117C56 120 36 121 34 117Z" fill={FEET} /></Mirror>
    <Pose mood={mood} at={[60, 112]} k={0.7}>
      <Mirror><path d="M32 66C20 74 13 88 15 99C16 104 22 103 25 99C31 92 36 84 37 74Z" fill={BLUE_2} transform={`rotate(${FLIPPERS[mood]} 33 70)`} /></Mirror>
      <path d="M60 10C82 10 93 25 93 45C93 56 96 66 96 82C96 104 82 114 60 114C38 114 24 104 24 82C24 66 27 56 27 45C27 25 38 10 60 10Z" fill={BLUE} />
      <path d="M60 32C68 26 86 30 87 46C87 56 80 60 84 72C90 92 80 109 60 109C40 109 30 92 36 72C40 60 33 56 33 46C34 30 52 26 60 32Z" fill={WHITE} />
      <path d="M52 14L48 5L58 11L61 2L65 12Z" fill={BLUE_2} />
      {open > 0 && <path d={`M52 55C53 ${61 + open} 56 ${65 + open} 60 ${65 + open}S67 ${61 + open} 68 55Z`} fill="#6b2230" />}
      <path d="M60 45C66 45 70 49 69.5 52.5C69 56 64 59 60 64.5C56 59 51 56 50.5 52.5C50 49 54 45 60 45Z" fill={BILL} />
      <path d="M56 50.5V51.5M64 50.5V51.5" stroke="#8996a3" strokeWidth="2.6" strokeLinecap="round" />
      {mood === "calm" && <path d="M47 63C51 68.5 69 68.5 73 63" stroke={BILL} strokeWidth="2.6" strokeLinecap="round" fill="none" />}
      <Blush l={[41, 58]} r={[79, 58]} fill="#f6a294" />
      <Eyes mood={mood} l={[45, 42]} r={[75, 42]} size={8.8} lid={BLUE} line={INK} />
    </Pose>
    <Sign mood={mood} at={[108, 24]} />
  </>;
}
