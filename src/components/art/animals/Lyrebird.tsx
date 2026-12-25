import type { Mood } from "../Animal";
import { Eyes, Mirror, Pose, Sign } from "./parts";

const BODY = "#93654f", BODY_2 = "#744d3c", THROAT = "#d6824f", PLUME = "#dc9050", BAND = "#bd6f3a", LACE = "#d9c8b2", LACE_2 = "#bfa88e";
const BEAK: Record<Mood, number> = { calm: 0, happy: 14, thinking: 0, oops: 6, wow: 15 };
/** Half of the lyre: out, in again, and a curl at the tip. */
const LYRE = "M58 112C32 106 10 84 12 58C13 42 24 36 23 22C22 11 8 8 7 18C7 23 12 24 13 20";

export function Lyrebird({ mood }: { mood: Mood }) {
  const open = BEAK[mood];
  return <>
    <path d="M60 116C36 108 15 88 15 62C15 48 24 42 27 28C30 18 38 17 41 23C43 9 56 7 60 16C64 7 77 9 79 23C82 17 90 18 92 28C95 42 105 48 105 62C105 88 84 108 60 116Z" fill={LACE} />
    <path d="M60 24V70M46 24L55 70M74 24L65 70M34 32C34 46 40 60 50 74M86 32C86 46 80 60 70 74M25 58C28 68 36 78 48 84M95 58C92 68 84 78 72 84" stroke={LACE_2} strokeWidth="2.2" strokeLinecap="round" fill="none" />
    <Mirror>
      <path d={LYRE} fill="none" stroke={PLUME} strokeWidth="11" strokeLinecap="round" />
      <path d={LYRE} fill="none" stroke={BAND} strokeWidth="11" strokeDasharray="2.6 9" strokeDashoffset="-7" />
      <circle cx="13" cy="19" r="5.5" fill={BODY_2} />
    </Mirror>
    <path d="M32 120C27 102 40 88 60 88C80 88 93 102 88 120Z" fill={BODY} />
    <path d="M32 120C28 106 32 97 41 92C50 99 52 111 49 120ZM88 120C92 106 88 97 79 92C70 99 68 111 71 120Z" fill={BODY_2} />
    <Pose mood={mood} at={[60, 94]}>
      <path d="M49 49C44 41 48 36 53 38C53 31 61 30 63 36C68 32 74 37 71 46C68 51 54 53 49 49Z" fill={BODY_2} />
      <path d="M35 70C35 53 45 43 60 43C76 43 86 54 86 70C86 87 76 97 60 97C44 97 35 87 35 70Z" fill={BODY} />
      <path d="M43 89C48 83 73 83 78 89C73 95 68 97 60 97C52 97 48 95 43 89Z" fill={THROAT} />
      <path d="M64 77C72 76 84 77 92 80C86 84 72 86 65 83Z" fill="#6d6462" transform={`rotate(${open} 65 80)`} />
      <path d="M61 80C60 73 66 69 74 71C83 73 90 76 95 81C84 82 71 83 61 80Z" fill="#474142" transform={`rotate(${-open} 65 80)`} />
      <Eyes mood={mood} l={[50, 67]} r={[74, 63]} size={9} rSize={8} lid={BODY_2} line={mood === "happy" ? "#ffe3c9" : "#3a241b"} />
    </Pose>
    <Sign mood={mood} at={[90, 38]} spark="#b3541e" />
  </>;
}
