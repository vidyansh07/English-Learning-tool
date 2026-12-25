/** Memory strength drawn as a gum tree growing: seed, sprout, sapling, tree. Shape changes with colour, never colour alone. */
import type { Strength } from "@/engine/srs";

export const STRENGTH: Record<Strength, { label: string; line: string }> = {
  new: { label: "New", line: "You have not practised this yet." },
  learning: { label: "Learning", line: "Just planted. See it again soon or it fades." },
  growing: { label: "Growing", line: "It stays for some days now." },
  locked: { label: "Locked in", line: "You should remember this for three weeks or more." },
};
const SHAPE: Record<Strength, React.ReactNode> = {
  new: <><path d="M5 25h22" stroke="var(--line-2)" strokeWidth="2.600" strokeLinecap="round" /><ellipse cx="16" cy="19.500" rx="4.400" ry="5.200" fill="var(--bg-2)" stroke="var(--line-2)" strokeWidth="2.400" /></>,
  learning: <><path d="M5 27h22" stroke="var(--line-2)" strokeWidth="2.600" strokeLinecap="round" /><path d="M16 26v-9" stroke="var(--gum)" strokeWidth="2.600" strokeLinecap="round" /><path d="M16 18c-5 .4-7.500-2-7.800-6.200C12.800 11.500 15.800 13.600 16 18z" fill="var(--gum)" /></>,
  growing: <><path d="M5 28h22" stroke="var(--line-2)" strokeWidth="2.600" strokeLinecap="round" /><path d="M16 27V12" stroke="var(--gum)" strokeWidth="2.600" strokeLinecap="round" /><path d="M16 22c-5.200.3-7.700-2-8-6 4.600-.3 7.700 1.700 8 6zM16 18c5.200.3 7.700-2 8-6-4.600-.3-7.700 1.700-8 6zM16 13c-3.400-2.600-3.700-6.300 0-10 3.700 3.700 3.400 7.400 0 10z" fill="var(--gum)" /></>,
  locked: <><path d="M4 29h24" stroke="var(--line-2)" strokeWidth="2.600" strokeLinecap="round" /><path d="M16 28V15M16 22l5-4.500" stroke="var(--wattle-deep)" strokeWidth="3" strokeLinecap="round" /><path d="M16 2.500a6.500 6.500 0 0 1 6.300 4.700A5.800 5.800 0 0 1 21 18.600H10.500A5.800 5.800 0 0 1 9.700 7.200 6.500 6.500 0 0 1 16 2.500z" fill="var(--gum)" /><circle cx="12.500" cy="12" r="1.500" fill="var(--wattle)" /><circle cx="19" cy="9" r="1.500" fill="var(--wattle)" /><circle cx="18.500" cy="14.500" r="1.500" fill="var(--wattle)" /></>,
};
export function Growth({ level, size = 32, label }: { level: Strength; size?: number; /** Leave out when the level is also written beside it. */ label?: boolean }) {
  return <svg viewBox="0 0 32 32" width={size} height={size} fill="none" role={label ? "img" : undefined} aria-label={label ? STRENGTH[level].label : undefined} aria-hidden={label ? undefined : true}>{SHAPE[level]}</svg>;
}
