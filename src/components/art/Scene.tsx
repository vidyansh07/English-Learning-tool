/**
 * Small decorative bush scenes. All of them use the colour tokens, so dark mode works by itself, and all are hidden
 * from screen readers. They fill the width of their parent; set `className` or `style` to size them.
 */
import type { CSSProperties } from "react";

interface SceneProps { className?: string; style?: CSSProperties }

const mix = (a: string, share: number, b: string) => `color-mix(in srgb, var(--${a}) ${share}%, var(--${b}))`;
const BARK = mix("wattle-deep", 42, "bottlebrush-tint"), BARK_DEEP = mix("wattle-deep", 74, "bottlebrush-tint"), BARK_PALE = mix("wattle-deep", 20, "bottlebrush-tint");
const LEAF = mix("gum", 80, "lagoon"), LEAF_SOFT = mix("gum", 52, "gum-tint"), LEAF_RIB = mix("gum", 40, "gum-tint");

/** A sickle-shaped gum leaf hanging from (x, y); `r` turns it, `soft` is the paler one behind. */
function Leaf({ x, y, r = 0, s = 1, soft }: { x: number; y: number; r?: number; s?: number; soft?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      <path d="M0 0C10 7 14 24 5 46C-6 32 -9 12 0 0Z" fill={soft ? LEAF_SOFT : LEAF} />
      {!soft && <path d="M1 7C5 17 6 28 4.5 37" fill="none" stroke={LEAF_RIB} strokeWidth="1.6" strokeLinecap="round" />}
    </g>
  );
}
/** One fluffy wattle flower. */
function Ball({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${r / 8})`}>
      <circle r="7.2" fill="var(--wattle)" /><circle r="7" fill="none" stroke="var(--wattle)" strokeWidth="3.6" strokeDasharray="0.1 2.65" strokeLinecap="round" />
      <path d="M-3.5 -2V-1.9M0 -4V-3.9M-1 1V1.1M3 -1.5V-1.4" stroke="var(--wattle-tint)" strokeWidth="2" strokeLinecap="round" />
    </g>
  );
}
function Nut({ x, y, r }: { x: number; y: number; r: number }) {
  return <path d="M0 0V5M-4 6C-6 12 -4 16 0 16S6 12 4 6L6 3H-6Z" transform={`translate(${x} ${y}) rotate(${r})`} fill={BARK_DEEP} stroke={BARK_DEEP} strokeWidth="1.6" strokeLinejoin="round" />;
}

/** A gum branch that a bird can sit on. Its top edge is about a quarter of the way down, so put the feet there. */
export function GumBranch({ className, style }: SceneProps) {
  return (
    <svg viewBox="0 0 320 84" width="100%" aria-hidden className={className} style={style}>
      <Leaf x={38} y={30} r={26} soft /><Leaf x={278} y={20} r={-34} soft /><Leaf x={248} y={28} r={22} soft s={0.9} />
      <path d="M0 21C40 17 80 22 130 23C180 24 214 20 244 16C268 13 292 9 318 2L320 7C300 17 286 22 268 26C272 33 278 38 288 42L285 46C272 42 262 36 256 28C232 34 204 36 172 37C120 39 60 36 0 44Z" fill={BARK} />
      <path d="M0 21C40 17 80 22 130 23C180 24 214 20 244 16C250 15 256 14 262 13C250 20 226 25 190 27C130 30 70 24 0 29Z" fill={BARK_PALE} />
      <path d="M60 33H84M112 34H122M196 31L214 29" stroke={BARK_DEEP} strokeWidth="2.6" strokeLinecap="round" />
      <Leaf x={52} y={33} r={-8} /><Leaf x={66} y={33} r={14} s={0.8} soft /><Leaf x={284} y={43} r={-62} s={0.8} /><Leaf x={286} y={43} r={-14} s={0.8} /><Leaf x={306} y={10} r={-4} s={0.9} /><Leaf x={300} y={11} r={28} s={0.7} soft /><Leaf x={232} y={31} r={8} s={0.85} />
      <Nut x={88} y={36} r={12} /><Nut x={98} y={36} r={-14} />
    </svg>
  );
}

function Gum({ x, y, s = 1, flip }: { x: number; y: number; s?: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <path d="M-3 0C-1 -14 -4 -22 2 -36L-10 -48L-7 -50L4 -41L10 -56L14 -55L9 -38C5 -24 6 -12 8 0Z" fill={BARK_PALE} />
      <path d="M-26 -50C-28 -60 -18 -66 -10 -62C-8 -72 8 -76 14 -68C22 -72 32 -66 30 -57C36 -52 30 -44 22 -46C16 -42 8 -44 4 -48C-2 -42 -10 -42 -14 -46C-20 -44 -25 -46 -26 -50Z" fill={LEAF} />
      <path d="M-14 -56C-12 -61 -4 -62 0 -58M10 -62C15 -65 21 -62 22 -58" fill="none" stroke={LEAF_SOFT} strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}
/** A wide, low landscape for page headers. 96 px high unless `style` says otherwise; the sides are cropped on a phone. */
export function Hills({ className, style }: SceneProps) {
  return (
    <svg viewBox="0 0 1100 120" width="100%" height={96} preserveAspectRatio="xMidYMax slice" aria-hidden className={className} style={style}>
      <circle cx="622" cy="54" r="25" fill="var(--wattle)" />
      <path d="M0 74C70 58 130 50 190 62C250 40 330 34 400 58C450 46 520 44 580 62C650 40 730 38 800 60C870 42 960 40 1100 66V120H0Z" fill={mix("lagoon", 24, "bg")} />
      <path d="M0 92C90 70 180 72 270 84C370 62 470 66 560 84C660 70 740 66 830 82C920 68 1010 70 1100 84V120H0Z" fill={mix("gum", 30, "bg")} />
      <Gum x={452} y={94} s={0.86} /><Gum x={150} y={96} s={0.88} flip /><Gum x={905} y={97} s={0.9} /><Gum x={948} y={98} s={0.62} flip /><Gum x={700} y={96} s={0.58} flip />
      <path d="M0 106C120 88 250 90 380 98C520 84 640 90 760 100C880 88 1000 92 1100 100V120H0Z" fill={mix("gum", 48, "bg")} />
      <path d="M500 105L497 97M503 105V95M506 105L510 98M322 107L319 99M325 107V97M328 107L332 100M806 108L803 100M809 108V98M812 108L816 101M600 108L597 101M603 108V99M606 108L610 102" stroke={LEAF} strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

/** A sprig of golden wattle for corners and empty spaces. 120 px wide unless `style` says otherwise. */
export function WattleSprig({ className, style }: SceneProps) {
  return (
    <svg viewBox="0 0 120 84" width={120} aria-hidden className={className} style={style}>
      <Leaf x={24} y={66} r={-128} s={0.85} soft /><Leaf x={46} y={58} r={-70} s={0.8} soft /><Leaf x={76} y={40} r={-84} s={0.72} soft />
      <path d="M6 74C40 68 78 46 106 16M40 62C40 52 44 44 50 38M62 50C70 52 76 56 80 62M82 36C82 28 80 22 78 17" fill="none" stroke={BARK_DEEP} strokeWidth="2.8" strokeLinecap="round" />
      <Leaf x={14} y={72} r={-168} s={0.8} /><Leaf x={30} y={68} r={-74} s={0.62} /><Leaf x={60} y={52} r={-172} s={0.75} /><Leaf x={92} y={30} r={-46} s={0.62} />
      <Ball x={42} y={46} r={6.5} /><Ball x={53} y={35} r={7.5} /><Ball x={39} y={33} r={5.5} /><Ball x={72} y={53} r={6} /><Ball x={83} y={63} r={7.5} /><Ball x={70} y={65} r={5.5} /><Ball x={78} y={13} r={7} /><Ball x={88} y={22} r={5.5} /><Ball x={92} y={9} r={5.5} /><Ball x={107} y={13} r={7.5} />
    </svg>
  );
}
