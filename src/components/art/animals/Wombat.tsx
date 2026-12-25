import type { Mood } from "../Animal";
import { Blush, Eyes, INK, Mirror, Mouth, Pose, Sign } from "./parts";

const FUR = "#9a8478", FUR_2 = "#7f6a60", FACE = "#b8a294", NOSE = "#4a3a38", EARTH = "#c0764a", EARTH_2 = "#a15c37";

export function Wombat({ mood }: { mood: Mood }) {
  return <>
    <path d="M14 114C8 84 26 62 60 62C94 62 112 84 106 114Z" fill={FUR_2} />
    <Pose mood={mood} at={[60, 84]} k={0.8}>
      <Mirror><path d="M20 34C16 18 22 10 31 12C40 14 44 22 44 30Z" fill={FUR_2} /><path d="M26 30C24 20 28 17 32 19C36 21 38 25 38 29Z" fill="#d9a79a" /></Mirror>
      <path d="M60 18C88 18 104 32 105 54C106 78 90 92 60 92C30 92 14 78 15 54C16 32 32 18 60 18Z" fill={FUR} />
      <path d="M60 46C76 46 88 56 88 70C88 84 76 90 60 90C44 90 32 84 32 70C32 56 44 46 60 46Z" fill={FACE} />
      <path d="M60 47C71 47 77 52 76 58C75 66 67 70 60 70C53 70 45 66 44 58C43 52 49 47 60 47Z" fill={NOSE} />
      <path d="M52 58V60M68 58V60" stroke="#251b1b" strokeWidth="4" strokeLinecap="round" /><path d="M54 51.5C58 50.5 62 50.5 66 51.5" stroke="#7d6763" strokeWidth="2.6" strokeLinecap="round" />
      <Mouth mood={mood} at={[60, 76]} w={20} />
      <Blush l={[27, 65]} r={[93, 65]} />
      <Eyes mood={mood} l={[35, 45]} r={[85, 45]} size={8.5} lid={FUR_2} line={INK} />
    </Pose>
    <path d="M4 120C6 108 20 102 34 104C46 98 74 98 86 104C100 102 114 108 116 120Z" fill={EARTH} />
    <path d="M4 120C12 114 24 116 34 114C50 118 72 112 86 116C98 112 110 115 116 120Z" fill={EARTH_2} />
    <Mirror><path d="M28 104C26 96 32 92 39 92C46 92 51 96 50 104C49 109 30 109 28 104Z" fill={FUR} /><path d="M33 104V109M39 105V110M45 104V109" stroke="#f3e6d8" strokeWidth="3.2" strokeLinecap="round" /></Mirror>
    <Sign mood={mood} at={[111, 14]} />
  </>;
}
