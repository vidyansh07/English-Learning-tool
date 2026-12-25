import type { Mood } from "../Animal";
import { Eyes, Pose, Sign } from "./parts";

const SKIN = "#5fa556", SKIN_2 = "#458343", PALE = "#dbe8a4", TOOTH = "#fffdf2", WATER = "#6cc6cf", WATER_2 = "#46a9b6";
const JAW: Record<Mood, number> = { calm: 0, happy: 20, thinking: 0, oops: 6, wow: 24 };

export function Crocodile({ mood }: { mood: Mood }) {
  const jaw = JAW[mood];
  return <>
    <path d="M2 106L4 88L12 94L15 78L24 86L29 70L38 80L44 66L54 76V108Z" fill={SKIN_2} />
    <path d="M2 108C8 92 28 78 52 74C76 74 90 92 92 108Z" fill={SKIN} />
    <Pose mood={mood} at={[40, 84]} k={0.7}>
      {jaw > 0 && <path d="M40 66L112 58L104 84L46 82Z" fill="#6b2230" transform={mood === "oops" ? "translate(20 16) scale(.76)" : undefined} />}
      {jaw > 10 && <path d="M52 78C66 66 90 70 100 82L58 88Z" fill="#f58a8f" />}
      <g transform={`rotate(${jaw * 0.6} 38 74)`}><path d="M50 73L54 66L58 73ZM66 74L70 67L74 74ZM82 74L86 67L90 74Z" fill={TOOTH} /><path d="M24 70C48 74 86 74 112 72C113 82 104 87 92 88C70 91 44 94 32 88C25 84 22 78 24 70Z" fill={PALE} /></g>
      <g transform={`rotate(${-jaw * 0.6} 38 70)`}>
        <path d="M58 71L62.5 80L67 71ZM76 71L80.5 80L85 71ZM94 70L98.5 79L103 70Z" fill={TOOTH} />
        <circle cx="70" cy="36" r="12.5" fill={SKIN_2} /><circle cx="44" cy="39" r="14.5" fill={SKIN_2} />
        <path d="M20 58C20 42 32 36 46 38C58 38 68 46 80 50C88 52 94 46 103 47C114 48 119 56 118 64C117 73 110 74 102 74H40C28 74 20 70 20 58Z" fill={SKIN} />
        <path d="M100 53C102 51 105 51 107 53" stroke="#2f5f30" strokeWidth="3.2" strokeLinecap="round" fill="none" /><path d="M76 60H80M86 63H90M66 57H70" stroke={SKIN_2} strokeWidth="4" strokeLinecap="round" />
        <Eyes mood={mood} l={[44, 38]} r={[70, 35]} size={10} rSize={8.8} lid="#7cbd70" line={mood === "happy" ? "#f5f9dc" : "var(--ink)"} />
      </g>
      {jaw === 0 && <path d="M28 66C27 74 32 77 38 74" stroke="#2f5f30" strokeWidth="2.8" strokeLinecap="round" fill="none" />}
    </Pose>
    <path d="M0 104C8 98 14 98 22 103C30 108 38 108 46 103C54 98 62 98 70 103C78 108 86 108 94 103C102 98 110 98 120 104V114C120 118 118 120 114 120H6C2 120 0 118 0 114Z" fill={WATER} /><path d="M18 113H34M50 110H78M94 114H106" stroke={WATER_2} strokeWidth="3" strokeLinecap="round" />
    <Sign mood={mood} at={[106, 24]} />
  </>;
}
