import type { Mood } from "../Animal";
import { Eyes, INK, Mirror, Mouth, Pose, Sign } from "./parts";

const FUR = "#dfa765", FUR_2 = "#c08342", PALE = "#fcefd9", NOSE = "#3f3431";
export function Dingo({ mood }: { mood: Mood }) {
  return <>
    <path d="M84 116C104 118 120 102 116 82C114 70 106 60 98 62C94 63 98 68 98 74C98 84 92 92 82 96Z" fill={FUR_2} /><path d="M98 74C98 68 94 63 98 62C106 60 114 70 116 82L110 79L107 84L103 78Z" fill={PALE} />
    <path d="M26 120C22 96 38 78 60 78C82 78 98 96 94 120Z" fill={FUR} />
    <path d="M44 88H76C82 98 76 112 60 116C44 112 38 98 44 88Z" fill={PALE} />
    <Mirror><path d="M26 120C25 111 32 107 39 108C47 109 50 114 49 120Z" fill={PALE} /></Mirror>
    <Pose mood={mood} at={[60, 88]}>
      <Mirror><path d="M29 44C20 34 18 20 22 9C23 5 27 4 31 6C42 11 51 20 55 30Z" fill={FUR} /><path d="M33 34C27 28 26 20 28 14C36 18 43 23 47 29Z" fill="#9c6236" /></Mirror>
      <path d="M60 20C82 20 95 33 95 51C95 64 86 69 82 78C78 87 70 92 60 92C50 92 42 87 38 78C34 69 25 64 25 51C25 33 38 20 60 20Z" fill={FUR} />
      <path d="M60 20C64 20 67 20.4 70 21C65 30 64 40 64 52H56C56 40 55 30 50 21C53 20.4 56 20 60 20Z" fill="#cf9552" />
      <path d="M60 54C72 54 80 62 82 76C78 87 70 92 60 92C50 92 42 87 38 76C40 62 48 54 60 54Z" fill={PALE} />
      <path d="M60 56C68 56 72.5 59.5 71.5 64C70 69.5 64.5 72 60 72C55.5 72 50 69.5 48.5 64C47.5 59.5 52 56 60 56Z" fill={NOSE} /><path d="M55.5 60C58.5 59 61.5 59 64.5 60" stroke="#7d6c67" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <Mouth mood={mood} at={[60, 78]} w={20} />
      <Eyes mood={mood} l={[43, 47]} r={[77, 47]} size={9} lid={FUR_2} line={INK} />
    </Pose>
    <Sign mood={mood} at={[108, 44]} />
  </>;
}
