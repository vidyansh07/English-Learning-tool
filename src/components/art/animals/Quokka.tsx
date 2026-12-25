import type { Mood } from "../Animal";
import { Blush, Eyes, INK, Mirror, Mouth, Pose, Sign } from "./parts";

const FUR = "#b98a63", FUR_2 = "#8f6846", PALE = "#ecd2b4", NOSE = "#43302b", LEAF = "#5fae6d", LEAF_2 = "#3f8c50";

export function Quokka({ mood }: { mood: Mood }) {
  return <>
    <path d="M84 112C98 116 112 110 114 96" stroke={FUR_2} strokeWidth="5.5" strokeLinecap="round" fill="none" />
    <path d="M28 112C22 90 38 76 60 76C82 76 98 90 92 112C90 119 80 118 60 118C40 118 30 119 28 112Z" fill={FUR} />
    <path d="M44 118C40 102 48 92 60 92C72 92 80 102 76 118Z" fill={PALE} />
    <Mirror><path d="M44 120H16C10 120 10 112 17 111C24 110 30 104 38 105C46 106 50 114 44 120Z" fill={FUR_2} /></Mirror>
    <Pose mood={mood} at={[60, 88]}>
      <Mirror><path d="M34 32C27 24 27 11 36 8C46 6 52 14 51 25Z" fill={FUR_2} /><path d="M38 26C34 21 34 14 39 13C44 13 47 18 46 24Z" fill="#c99a78" /></Mirror>
      <path d="M60 18C78 18 88 28 90 42C92 52 99 58 98 68C96 82 80 91 60 91C40 91 24 82 22 68C21 58 28 52 30 42C32 28 42 18 60 18Z" fill={FUR} />
      <path d="M60 18C68 18 75 20 80 24C74 30 68 40 66 50H54C52 40 46 30 40 24C45 20 52 18 60 18Z" fill={FUR_2} />
      <path d="M60 52C70 52 74 62 84 66C80 82 72 89 60 89C48 89 40 82 36 66C46 62 50 52 60 52Z" fill={PALE} />
      <path d="M60 50C68 50 72 53.5 71 58C69.5 63.5 64 66 60 66C56 66 50.5 63.5 49 58C48 53.5 52 50 60 50Z" fill={NOSE} /><path d="M56 54C58.5 53 61.5 53 64 54" stroke="#7d6763" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      <Mouth mood={mood} at={[60, 72]} w={mood === "calm" || mood === "happy" ? 25 : 18} />
      <Blush l={[32, 68]} r={[88, 68]} rx={6} fill="#f08c74" />
      <Eyes mood={mood} l={[43, 46]} r={[77, 46]} size={9} lid={FUR_2} line={INK} />
    </Pose>
    <path d="M60 114C54 104 57 94 66 88C72 98 70 108 60 114Z" fill={LEAF} transform="rotate(24 60 110)" /><path d="M60 114L65 97" stroke={LEAF_2} strokeWidth="2.2" strokeLinecap="round" transform="rotate(24 60 110)" />
    <Mirror><path d="M36 98C40 96 50 102 55 107C59 111 54 117 49 115C42 113 32 106 36 98Z" fill={FUR_2} /></Mirror>
    <Sign mood={mood} at={[108, 28]} />
  </>;
}
