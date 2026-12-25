import type { Mood } from "../Animal";
import { Eyes, Pose, Sign } from "./parts";

const SKIN = "#8b8a4e", SKIN_2 = "#6d6c3a", SPOT = "#ecd06a", PALE = "#f1e3ac";
const JAW: Record<Mood, number> = { calm: 0, happy: 14, thinking: 0, oops: 5, wow: 16 };

export function Goanna({ mood }: { mood: Mood }) {
  const jaw = JAW[mood];
  return <>
    <path d="M50 119C26 122 2 114 4 92C5 76 20 72 25 81C29 89 18 91 19 97C21 106 38 106 52 103Z" fill={SKIN_2} />
    <path d="M7 86L18 90M8 104L20 99M24 116L27 105M39 119L39 107" stroke={SPOT} strokeWidth="3.6" strokeLinecap="round" />
    <path d="M34 120C30 98 33 74 36 54H72C72 76 88 94 86 120Z" fill={SKIN} />
    <path d="M56 120C52 100 56 80 58 54H72.8C72.8 76 88.8 94 86.8 120Z" fill={PALE} />
    <path d="M58 82H73M57 95H79M55 108H85" stroke="#dcc884" strokeWidth="3" strokeLinecap="round" />
    <g fill={SPOT}><circle cx="45" cy="82" r="3.6" /><circle cx="42" cy="96" r="3.6" /><circle cx="50" cy="91" r="2.8" /><circle cx="46" cy="108" r="3.6" /></g>
    <path d="M82 94C92 94 99 101 98 110" stroke={SKIN_2} strokeWidth="9" strokeLinecap="round" fill="none" /><path d="M97 110L91 116M98 111L98.5 118M99 110L106 115" stroke={SKIN_2} strokeWidth="3.6" strokeLinecap="round" />
    <Pose mood={mood} at={[54, 74]}>
      {(mood === "calm" || mood === "happy") && <path d="M100 57C107 58 111 60 115 64M113 62.5L120 62M113 62.5L116 70" stroke="#e0637a" strokeWidth="3" strokeLinecap="round" fill="none" transform={mood === "happy" ? "rotate(6 70 56)" : undefined} />}
      {jaw > 0 && <path d="M66 56L106 50L103 66L70 68Z" fill="#6b2230" transform={mood === "oops" ? "translate(6 5) scale(.92)" : undefined} />}
      <path d="M36 58C60 60 88 58 111 55C109 65 90 72 68 75C50 77 38 72 36 58Z" fill={PALE} transform={`rotate(${jaw} 56 60)`} />
      <circle cx="80" cy="33" r="11" fill={SKIN_2} />
      <path d="M28 48C28 32 42 25 56 26C74 27 90 39 107 45C116 48 117 57 109 59C90 62 66 62 52 65C38 68 28 62 28 48Z" fill={SKIN} transform={`rotate(${-jaw * 0.5} 50 56)`} />
      <path d="M44 72C36 70 30 62 28 50L52 60Z" fill={SKIN} />
      <g fill={SPOT}><circle cx="37" cy="44" r="3.4" /><circle cx="36" cy="55" r="3" /><circle cx="45" cy="60" r="2.6" /></g><path d="M102 49L105 50" stroke="#4a4925" strokeWidth="3" strokeLinecap="round" />
      <Eyes mood={mood} l={[56, 35]} r={[80, 32]} size={10} rSize={8.5} lid={SKIN_2} line={mood === "happy" ? "#fdf1c2" : "var(--ink)"} />
    </Pose>
    <Sign mood={mood} at={[108, 18]} />
  </>;
}
