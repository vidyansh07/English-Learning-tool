import type { Mood } from "../Animal";
import { Eyes, Pose, Sign } from "./parts";

const CREAM = "#fbf0dc", CREAM_2 = "#ecd9b8", BROWN = "#7f5945", BROWN_2 = "#5b3d30", BLUE = "#3fa3dd", BLUE_2 = "#8fd0f2", BILL = "#4a4647", HORN = "#e0b98a";
/** How far the big beak opens: [upper turn, lower turn]. */
const BEAK: Record<Mood, [number, number]> = { calm: [0, 0], happy: [-17, 15], thinking: [0, 0], oops: [2, 9], wow: [-9, 17] };

export function KookaburraHead({ mood }: { mood: Mood }) {
  const [up, down] = BEAK[mood], open = down > 0;
  return <>
    <path d="M24 28L7 20L17 34L4 36L19 48Z" fill={BROWN} />
    <path d="M16 48C14 26 32 10 55 10C78 10 93 25 93 45C93 68 77 81 54 81C32 81 17 68 16 48Z" fill={CREAM} />
    <path d="M18 38C22 20 37 10 55 10C70 10 82 16 88 27C78 24 72 20 62 22C48 25 34 24 18 38Z" fill={BROWN} />
    <path d="M44 12L39 21M56 10.5L52 19.5M68 12.5L66 19.5" stroke={BROWN_2} strokeWidth="3" strokeLinecap="round" fill="none" />
    <path d="M90 34C70 26 42 30 15 50C16 58 19 63 23 67C32 60 44 57 60 58C74 58 88 56 93 48Z" fill={BROWN_2} />
    <Eyes mood={mood} l={[49, 45]} r={[78, mood === "happy" ? 35 : 39]} size={10} rSize={8.5} lid={BROWN} line={mood === "happy" ? CREAM : BROWN_2} />
    {open && <path d="M66 58L100 46L106 60L98 74L68 66Z" fill="#6b2230" transform={mood === "oops" ? "translate(14 13) scale(.8)" : undefined} />}
    {open && mood !== "oops" && <path d="M68 65C80 55 94 58 98 68L90 73Z" fill="#f58a8f" />}
    <path d="M60 60C74 65 94 65 108 64C100 76 78 80 65 73C61 70 59 65 60 60Z" fill={HORN} transform={`rotate(${down} 62 64)`} />
    <path d="M58 60C58 51 67 46 78 48C94 50 108 55 117 65C113 68 106 67 98 66C84 65 70 66 60 64Z" fill={BILL} transform={`rotate(${up} 62 60)`} />
    {!open && <path d="M55.5 58C56.5 63 62 65 70 65.5C84 66.5 98 67 110 65" stroke="#2f2c2e" strokeWidth="2.2" strokeLinecap="round" fill="none" />}
    <path d="M73 55L81 56" stroke="#2f2c2e" strokeWidth="2.6" strokeLinecap="round" transform={`rotate(${up} 62 60)`} />
  </>;
}
export function KookaburraBody() {
  return <>
    <path d="M24 120C16 96 28 74 54 72C80 70 95 92 93 120Z" fill={CREAM} />
    <path d="M93 120C94 104 88 88 76 79C82 94 82 108 78 120Z" fill={CREAM_2} />
    <path d="M18 120C10 98 18 76 36 72C52 80 58 100 54 120Z" fill={BROWN} />
    <path d="M54 120C56 104 52 90 44 80C48 94 46 108 40 120Z" fill={BROWN_2} />
    <path d="M27 86L28.5 88M36.5 85L38 87M21.5 96L23 98M31.5 97L33 99M41.5 95L42 97M21 108L22.5 110M31 109L32.5 111" stroke={BLUE} strokeWidth="7.5" strokeLinecap="round" /><path d="M36.5 85L37 85.6M31.5 97L32 97.6M21 108L21.5 108.6" stroke={BLUE_2} strokeWidth="4" strokeLinecap="round" />
  </>;
}
export function Kookaburra({ mood }: { mood: Mood }) {
  return <>
    <KookaburraBody />
    <Pose mood={mood} at={[52, 78]}><KookaburraHead mood={mood} /></Pose>
    <Sign mood={mood} at={[106, 22]} />
  </>;
}
