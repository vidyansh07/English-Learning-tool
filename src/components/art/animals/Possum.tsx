import type { Mood } from "../Animal";
import { Eyes, INK, Mirror, Mouth, Pose, Sign } from "./parts";

const FUR = "#b3b0bd", FUR_2 = "#8f8b9c", PALE = "#f5f0ea", PINK = "#f0a3a6", TAIL = "#625a72", TAIL_2 = "#827a93";

export function Possum({ mood }: { mood: Mood }) {
  return <>
    <path d="M54 117C22 124 0 106 3 78C5 60 14 54 17 42C19 33 29 34 30 44C31 58 27 68 28 78C29 90 40 96 54 98Z" fill={TAIL} />
    <path d="M11 84C11 74 15 67 19 60M20 100C17 95 16 91 16 86" stroke={TAIL_2} strokeWidth="5" strokeLinecap="round" fill="none" />
    <path d="M34 120C28 98 42 80 66 80C90 80 102 98 96 120Z" fill={FUR} />
    <path d="M50 120C47 104 54 94 66 94C78 94 84 104 82 120Z" fill={PALE} />
    <Pose mood={mood} at={[66, 90]}>
      <Mirror x={66}><path d="M50 42C34 44 20 34 20 18C20 9 28 5 36 9C48 14 56 24 58 34Z" fill={FUR_2} /><path d="M46 36C35 35 27 27 27 18C28 13 32 13 36 16C44 21 49 27 51 34Z" fill={PINK} /></Mirror>
      <path d="M66 24C86 24 98 36 98 51C98 62 89 68 84 76C79 86 74 93 66 93C58 93 53 86 48 76C43 68 34 62 34 51C34 36 46 24 66 24Z" fill={FUR} />
      <path d="M66 24C68 34 69 46 72 60H60C63 46 64 34 66 24Z" fill={FUR_2} />
      <path d="M60 60C52 66 40 62 38 52C38 42 46 37 54 39C61 41 63 52 60 60ZM72 60C80 66 92 62 94 52C94 42 86 37 78 39C71 41 69 52 72 60Z" fill={FUR_2} />
      <path d="M66 62C74 62 80 68 82 77C78 87 74 93 66 93C58 93 54 87 50 77C52 68 58 62 66 62Z" fill={PALE} />
      <path d="M66 64C72 64 75.5 67 74.5 71C73.5 75.5 69 77 66 77C63 77 58.5 75.5 57.5 71C56.5 67 60 64 66 64Z" fill="#e88b93" /><path d="M62.5 67.5C65 66.5 67 66.5 69.5 67.5" stroke="#fbd3d1" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      <Mouth mood={mood} at={[66, 82]} w={15} />
      <Eyes mood={mood} l={[50, 51]} r={[82, 51]} size={9.5} lid={FUR} line={mood === "happy" ? "#fff" : INK} />
    </Pose>
    <Mirror x={66}><path d="M40 112C39 105 45 102 51 104C57 106 59 111 57 115C54 120 41 119 40 112Z" fill={FUR_2} /></Mirror>
    <Sign mood={mood} at={[113, 66]} />
  </>;
}
