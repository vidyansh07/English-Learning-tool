import type { Mood } from "../Animal";
import { Eyes, INK, Mirror, Pose, Sign } from "./parts";

const PINK = "#ee7d93", PINK_2 = "#d95f79", CAP = "#fbd9d8", GREY = "#a3afb8", GREY_2 = "#83919c", HORN = "#f0dfc4", HORN_2 = "#d3bd9b";
const OPEN: Record<Mood, number> = { calm: 0, happy: 9, thinking: 0, oops: 4, wow: 9 };
const WINGS: Record<Mood, number> = { calm: 0, happy: 24, thinking: 0, oops: 8, wow: 30 };

export function Galah({ mood }: { mood: Mood }) {
  const open = OPEN[mood];
  return <>
    <path d="M28 120C22 92 34 70 60 70C86 70 98 92 92 120Z" fill={PINK} />
    <path d="M46 98C48 102 52 102 54 98M66 98C68 102 72 102 74 98M56 110C58 114 62 114 64 110" stroke={PINK_2} strokeWidth="2.8" strokeLinecap="round" fill="none" />
    <Mirror><g transform={`rotate(${WINGS[mood]} 34 82)`}><path d="M36 78C20 82 10 100 14 120H30C38 110 42 92 36 78Z" fill={GREY} /><path d="M14 120C13 114 14 108 16 103L20 120ZM22 120L25 103L30 120Z" fill={GREY_2} /></g></Mirror>
    <Pose mood={mood} at={[60, 82]}>
      <path d="M42 24C36 14 42 6 49 10C50 1 62 0 64 8C71 3 80 9 76 20C72 28 50 32 42 24Z" fill={CAP} />
      <path d="M60 14C82 14 94 28 94 48C94 70 80 82 60 82C40 82 26 70 26 48C26 28 38 14 60 14Z" fill={PINK} />
      <path d="M60 13.4C79 13.4 91.5 24 94 40.5C82 32 72 34 60 34C48 34 38 32 26 40.5C28.5 24 41 13.4 60 13.4Z" fill={CAP} />
      <Mirror><circle cx="42" cy="46" r="13.5" fill="#f7a9b3" /></Mirror>
      {open > 0 && <path d={`M51 60C51 ${66 + open} 55 ${70 + open} 60 ${70 + open}S69 ${66 + open} 69 60Z`} fill={HORN_2} />}
      {open > 4 && <path d={`M53 62C53 ${64 + open} 56 ${67 + open} 60 ${67 + open}S67 ${64 + open} 67 62Z`} fill="#6b2230" />}
      <path d="M60 48C69 48 74 53 73 60C72 66 66 68 62 74C61 75.5 59 75.5 58 74C54 68 48 66 47 60C46 53 51 48 60 48Z" fill={HORN} />
      <path d="M56 54V55M64 54V55" stroke={HORN_2} strokeWidth="3.4" strokeLinecap="round" />
      <Eyes mood={mood} l={[42, 46]} r={[78, 46]} size={9} lid={PINK_2} line={INK} />
    </Pose>
    <Sign mood={mood} at={[108, 26]} />
  </>;
}
