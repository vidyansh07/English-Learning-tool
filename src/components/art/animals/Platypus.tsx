import type { Mood } from "../Animal";
import { Eyes, Pose, Sign } from "./parts";

const FUR = "#92603f", FUR_2 = "#774b30", BELLY = "#d9b48c", BILL = "#5f7893", BILL_2 = "#49607a", WEB = "#e8a24e";
const OPEN: Record<Mood, number> = { calm: 0, happy: 11, thinking: 0, oops: 3, wow: 10 };

export function Platypus({ mood }: { mood: Mood }) {
  const open = OPEN[mood];
  return <>
    <path d="M40 104C22 106 4 96 4 78C4 64 18 58 28 68C36 76 42 88 48 96Z" fill={FUR_2} />
    <path d="M11 76L24 90M20 68L36 88M24 70L10 86M33 80L20 97" stroke={BELLY} strokeWidth="2.2" strokeLinecap="round" opacity=".55" />
    <path d="M28 120C24 98 36 78 62 78C88 78 98 98 94 120Z" fill={FUR} />
    <path d="M42 120C40 104 48 92 62 92C76 92 84 104 82 120Z" fill={BELLY} />
    <path d="M18 118C16 110 24 104 33 108C40 111 42 116 40 120H20ZM84 120C82 116 84 111 91 108C100 104 108 110 106 118L104 120Z" fill={WEB} />
    <Pose mood={mood} at={[62, 90]}>
      <path d="M24 48C24 26 40 14 62 14C84 14 100 26 100 48C100 70 84 84 62 84C40 84 24 70 24 48Z" fill={FUR} />
      <path d="M36 25C44 17 54 14 62 14C70 14 80 17 88 25C78 22 70 21 62 21C54 21 46 22 36 25Z" fill={FUR_2} />
      {open > 0 && <path d={`M36 74C38 ${82 + open} 50 ${88 + open} 62 ${88 + open}C74 ${88 + open} 86 ${82 + open} 88 74Z`} fill={BILL_2} />}
      {open > 4 && <path d={`M42 78C44 ${80 + open} 52 ${83 + open} 62 ${83 + open}C72 ${83 + open} 80 ${80 + open} 82 78Z`} fill="#6b2230" />}
      <path d="M50 56C54 53 70 53 74 56C78 62 90 62 95 71C98 78 92 84 84 83C76 82 70 84 62 84C54 84 48 82 40 83C32 84 26 78 29 71C34 62 46 62 50 56Z" fill={BILL} />
      <path d="M55 66V69M69 66V69" stroke="#33465a" strokeWidth="3.4" strokeLinecap="round" />
      {open === 0 && <path d="M35 71C40 79 50 77 62 77C74 77 84 79 89 71" stroke="#33465a" strokeWidth="2.6" strokeLinecap="round" fill="none" />}
      <Eyes mood={mood} l={[43, 44]} r={[81, 44]} size={9.5} lid="#b98a62" line={mood === "happy" ? "#fbe3c4" : "#4a2c1b"} />
    </Pose>
    <Sign mood={mood} at={[108, 24]} />
  </>;
}
