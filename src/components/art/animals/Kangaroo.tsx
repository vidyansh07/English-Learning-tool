import type { Mood } from "../Animal";
import { Eyes, INK, Mirror, Mouth, Pose, Sign } from "./parts";

const FUR = "#d08a55", FUR_2 = "#b06d3e", PALE = "#f8e0c6", NOSE = "#43302c", BAND = "#1f9aa6";

export function Kangaroo({ mood }: { mood: Mood }) {
  return <>
    <path d="M34 120C22 120 2 116 3 96C4 86 14 84 16 92C18 102 30 104 42 102Z" fill={FUR_2} />
    <path d="M28 120C24 102 38 84 60 84C82 84 96 102 92 120Z" fill={FUR} />
    <path d="M44 120C42 106 48 94 60 94C72 94 78 106 76 120Z" fill={PALE} />
    <Mirror><path d="M36 98C30 104 32 112 46 113" stroke={FUR_2} strokeWidth="12" strokeLinecap="round" fill="none" /><path d="M36 109.5L41.5 112.3" stroke={BAND} strokeWidth="13.5" /></Mirror>
    <Pose mood={mood} at={[60, 92]}>
      <Mirror><path d="M41 38C28 28 24 12 30 1C43 6 55 18 55 34Z" fill={FUR} /><path d="M42 31C35 24 32 14 34 8C42 13 49 22 49 31Z" fill="#f0a994" /></Mirror>
      <path d="M60 24C79 24 88 37 88 52C88 63 80 68 78 80C76 92 70 99 60 99C50 99 44 92 42 80C40 68 32 63 32 52C32 37 41 24 60 24Z" fill={FUR} />
      <path d="M60 60C70 60 77 68 77 79C76 92 70 99 60 99C50 99 44 92 43 79C43 68 50 60 60 60Z" fill={PALE} />
      <path d="M34.5 40C39 30 48 24 60 24C72 24 81 30 85.5 40C87 43 87.5 45 87.9 48.5C78 39 70 36 60 36C50 36 42 39 32.1 48.5C32.5 45 33 43 34.5 40Z" fill={BAND} />
      <path d="M60 64C67 64 71 67 70 71.5C69 76.5 64 79 60 79C56 79 51 76.5 50 71.5C49 67 53 64 60 64Z" fill={NOSE} />
      <path d="M56 67.5C58.5 66.5 61.5 66.5 64 67.5" stroke="#7d6763" strokeWidth="2.2" strokeLinecap="round" />
      <Mouth mood={mood} at={[60, 85]} w={17} />
      <Eyes mood={mood} l={[46, 53]} r={[74, 53]} size={8.8} lid={FUR_2} line={INK} />
    </Pose>
    <Sign mood={mood} at={[105, 40]} />
  </>;
}
