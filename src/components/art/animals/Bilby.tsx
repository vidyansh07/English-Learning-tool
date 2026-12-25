import type { Mood } from "../Animal";
import { Blush, Eyes, INK, Mirror, Mouth, Pose, Sign } from "./parts";

const FUR = "#aab4cf", FUR_2 = "#8590ad", PALE = "#f7f3f0", PINK = "#f3a9b0", TAIL = "#4f5470";

export function Bilby({ mood }: { mood: Mood }) {
  return <>
    <path d="M82 116C97 116 108 108 107 94" stroke={TAIL} strokeWidth="9" strokeLinecap="round" fill="none" /><path d="M107 94C107 88 109 83 113 79" stroke="#e8e6ec" strokeWidth="9" strokeLinecap="round" fill="none" />
    <path d="M30 120C24 102 38 88 60 88C82 88 96 102 90 120Z" fill={FUR} /><path d="M44 120C41 108 48 100 60 100C72 100 79 108 76 120Z" fill={PALE} />
    <Pose mood={mood} at={[60, 92]}>
      <Mirror><path d="M38 50C20 42 6 24 11 4C12 0 16 -1 20 1C38 9 52 24 56 42Z" fill={FUR_2} /><path d="M39 43C25 35 15 22 17 8C32 14 45 27 50 39Z" fill={PINK} /></Mirror>
      <path d="M60 30C80 30 91 40 90 54C89 65 80 71 76 80C73 92 70 105 60 105C50 105 47 92 44 80C40 71 31 65 30 54C29 40 40 30 60 30Z" fill={FUR} />
      <path d="M60 64C70 64 77 72 75 84C72 97 68 105 60 105C52 105 48 97 45 84C43 72 50 64 60 64Z" fill={PALE} />
      <path d="M60 74C66 74 70 77 69 81C68 85.5 63.5 87.5 60 87.5C56.5 87.5 52 85.5 51 81C50 77 54 74 60 74Z" fill="#e8798a" /><path d="M56.5 77.5C59 76.5 61 76.5 63.5 77.5" stroke="#fbc9cd" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      <Mouth mood={mood} at={[60, 92]} w={14} />
      <Blush l={[42, 68]} r={[78, 68]} rx={4.5} fill="#f08fa0" />
      <Eyes mood={mood} l={[45, 54]} r={[75, 54]} size={9.2} lid={FUR_2} line={INK} />
    </Pose>
    <Mirror><path d="M34 112C33 106 39 103 44 105C49 107 51 111 49 115C46 119 35 118 34 112Z" fill={FUR_2} /></Mirror>
    <Sign mood={mood} at={[111, 62]} />
  </>;
}
