import type { Mood } from "../Animal";
import { Eyes, Mouth, Pose, Sign } from "./parts";

const FUR = "#c9703f", FUR_2 = "#99502e", STRIPE = "#fdeed8", PALE = "#f7dcbc", DARK = "#553024";
const SNOUT_TURN: Record<Mood, number> = { calm: 0, happy: -8, thinking: -3, oops: 8, wow: -9 };

export function Numbat({ mood }: { mood: Mood }) {
  return <>
    <path d="M34 106C12 96 0 70 4 42C6 26 14 14 21 17C28 20 26 34 28 46C30 60 34 74 44 84Z" fill={FUR_2} /><path d="M9 52L15 47L20 52M10 66L17 61L23 66M15 80L22 75L29 79M10 38L15.5 33L21 38" stroke="#cf8255" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <path d="M24 100H40V113C40 122 20 122 20 113ZM66 100H86V113C88 122 66 122 66 113Z" fill={FUR_2} />
    <path d="M14 104C8 82 24 64 48 64C76 64 92 84 90 104C89 113 80 112 52 112C26 112 17 114 14 104Z" fill={FUR} />
    <path d="M41 64.5C46 64 58 65 62 67C56 80 54 96 56 112H43C38 96 37 80 41 64.5ZM20 78C24 73 28 70 34 67C29 82 30 98 35 112H25C17 104 16 88 20 78Z" fill={DARK} />
    <path d="M48 64C51 64 54 64.5 56 65C51 80 49 96 51 112H46C42 96 41 80 48 64ZM26 72C28 70.5 31 68.5 34 67C29 82 30 98 35 112H30C24 98 23 84 26 72Z" fill={STRIPE} />
    <Pose mood={mood} at={[68, 86]} k={0.8}>
      <path d="M48 32C40 24 42 11 51 9C60 11 65 21 63 31ZM80 29C78 18 84 10 91 12C97 18 95 27 90 33Z" fill={FUR_2} /><path d="M52 28C48 23 48 17 52 15C57 17 59 23 59 28Z" fill="#f0a994" />
      <g transform={`rotate(${SNOUT_TURN[mood]} 78 64)`}>
        <path d="M74 50C88 52 100 60 112 66C119 70 117 78 109 78C98 78 86 80 74 82Z" fill={PALE} /><path d="M106 63C114 64 120 69 118 73C115 77 107 74 104 70C103 67 104 64 106 63Z" fill={DARK} />
      </g>
      <path d="M38 53C38 35 50 24 70 24C89 24 99 36 99 52C99 62 93 70 87 76C81 84 75 87 66 86C49 85 38 71 38 53Z" fill={FUR} />
      <path d="M43 69C54 60 66 62 78 64C86 64 92 64 96 62C93 70 89 75 85 79C79 85 73 87 66 86C55 85 47 79 43 69Z" fill={PALE} />
      <path d="M40 62C49 46 62 38 76 42C86 42 95 44 99 48C99 56 97 60 95 63C85 64 79 60 68 58C57 57 49 62 43 69C41 67 40 65 40 62Z" fill={DARK} />
      <path d="M44 45C52 36 63 34 74 36M81 36.5C87 36.5 92 38 95 41" stroke={STRIPE} strokeWidth="3.6" strokeLinecap="round" fill="none" />
      <Mouth mood={mood} at={[80, 73]} w={15} line={DARK} />
      <Eyes mood={mood} l={[61, 51]} r={[86, 50]} size={9} rSize={8} lid={FUR_2} line={mood === "happy" ? STRIPE : DARK} />
    </Pose>
    <Sign mood={mood} at={[112, 28]} />
  </>;
}
