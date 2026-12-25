import type { Mood } from "../Animal";
import { Blush, Eyes, INK, Mirror, Mouth, Pose, Sign } from "./parts";

const FUR = "#9db0ba", FUR_2 = "#7f949f", PALE = "#eef3f3", NOSE = "#38434a", BARK = "#c99a72", LEAF = "#5fae6d";

export function Koala({ mood }: { mood: Mood }) {
  return <>
    <path d="M24 114C20 88 36 74 60 74C84 74 100 88 96 114Z" fill={FUR_2} /><path d="M42 114C40 96 48 88 60 88C72 88 80 96 78 114Z" fill={PALE} />
    <Pose mood={mood} at={[60, 84]} k={0.8}>
      <Mirror>
        <path d="M30 14C40 14 46 24 44 36C42 50 30 54 20 51C15 54 9 51 10 45C3 43 3 35 8 32C5 26 9 20 15 21C17 15 24 12 30 14Z" fill={FUR_2} />
        <path d="M31 24C37 26 38 36 34 41C29 46 23 44 22 41C18 43 14 39 17 35C13 32 16 27 20 28C21 23 27 22 31 24Z" fill={PALE} />
      </Mirror>
      <path d="M60 14C84 14 97 30 97 52C97 76 82 88 60 88C38 88 23 76 23 52C23 30 36 14 60 14Z" fill={FUR} />
      <path d="M40 78C42 70 50 67 60 67C70 67 78 70 80 78C74 85 67 88 60 88C53 88 46 85 40 78Z" fill={PALE} />
      <path d="M60 38C69 38 72 46 72 55C72 65 67 71 60 71C53 71 48 65 48 55C48 46 51 38 60 38Z" fill={NOSE} /><path d="M55 45C57 43 60 42.5 63 43" stroke="#75838b" strokeWidth="3" strokeLinecap="round" fill="none" />
      <Mouth mood={mood} at={[60, 77]} w={16} />
      <Blush l={[32, 63]} r={[88, 63]} />
      <Eyes mood={mood} l={[37, 47]} r={[83, 47]} size={8.5} lid={FUR_2} line={INK} />
    </Pose>
    <path d="M2 106C30 102 80 108 118 102L118 113C84 120 32 113 2 118Z" fill={BARK} />
    <path d="M104 104C100 96 104 86 114 82C118 92 114 101 104 104Z" fill={LEAF} />
    <Mirror><path d="M26 108C24 99 30 95 37 95C44 95 49 99 48 108C47 114 27 114 26 108Z" fill={FUR} /><path d="M31 108V113M37 109V114M43 108V113" stroke={NOSE} strokeWidth="3" strokeLinecap="round" /></Mirror>
    <Sign mood={mood} at={[108, 8]} />
  </>;
}
