/**
 * Simple mouth drawings. Two views: the lips from the front, and a cut through the head from the side,
 * facing left, for the tongue. Shapes are simplified, but the place of contact is correct.
 */
import type { ReactNode } from "react";
import s from "./mouth.module.css";

/* ---------- Lips, from the front ---------- */
interface LipShape { /** Half width of the mouth. */ w: number; /** How far it opens. */ open: number; /** Lip thickness: puckered lips look fuller. */ fat: number; upper?: boolean; lower?: boolean; tongue?: boolean }
const LIPS = {
  v: { w: 60, open: 13, fat: 13 }, w: { w: 20, open: 17, fat: 17 }, p: { w: 54, open: 0, fat: 12 },
  s: { w: 62, open: 13, fat: 10, upper: true, lower: true }, sh: { w: 34, open: 22, fat: 18, upper: true },
  ship: { w: 50, open: 17, fat: 12, upper: true }, sheep: { w: 64, open: 13, fat: 10, upper: true, lower: true },
  bed: { w: 52, open: 26, fat: 12, upper: true, tongue: true }, bad: { w: 60, open: 48, fat: 11, upper: true, tongue: true },
  cut: { w: 46, open: 42, fat: 12, upper: true, tongue: true }, pot: { w: 36, open: 42, fat: 15 }, port: { w: 24, open: 26, fat: 17 },
  full: { w: 32, open: 18, fat: 16 }, fool: { w: 20, open: 13, fat: 17 }, work: { w: 50, open: 15, fat: 12, upper: true }, uh: { w: 46, open: 18, fat: 12, upper: true }, ah: { w: 50, open: 54, fat: 12, upper: true, tongue: true },
} satisfies Record<string, LipShape>;
export type LipName = keyof typeof LIPS;

export function Lips({ shape, label }: { shape: LipName; label: string }) {
  const { w, open, fat, upper, lower, tongue } = LIPS[shape] as LipShape;
  const W = w + (w < 30 ? 15 : 11), cy = 66, t = open * 0.42, b = open * 0.58, id = `lips-${shape}`;
  const inner = `M${-w} 0 C ${-w * 0.6} ${-t * 1.25} ${-w * 0.25} ${-t * 1.05} 0 ${-t} C ${w * 0.25} ${-t * 1.05} ${w * 0.6} ${-t * 1.25} ${w} 0 C ${w * 0.62} ${b * 1.28} ${w * 0.3} ${b * 1.32} 0 ${b * 1.32} C ${-w * 0.3} ${b * 1.32} ${-w * 0.62} ${b * 1.28} ${-w} 0 Z`;
  const top = -t - fat, low = b * 1.32 + fat * 1.15;
  const outer = `M${-W} 0 C ${-W * 0.72} ${top * 0.55} ${-W * 0.42} ${top * 1.12} ${-W * 0.17} ${top * 1.1} C ${-W * 0.09} ${top * 1.08} ${-W * 0.05} ${top * 0.96} 0 ${top * 0.94} C ${W * 0.05} ${top * 0.96} ${W * 0.09} ${top * 1.08} ${W * 0.17} ${top * 1.1} C ${W * 0.42} ${top * 1.12} ${W * 0.72} ${top * 0.55} ${W} 0 C ${W * 0.7} ${low * 0.78} ${W * 0.36} ${low} 0 ${low} C ${-W * 0.36} ${low} ${-W * 0.7} ${low * 0.78} ${-W} 0 Z`;
  return (
    <svg viewBox="0 20 180 106" className={s.svg} role="img" aria-label={label}>
      <g transform={`translate(90 ${cy})`}>
        <path d={outer} className={s.lip} />
        {open > 0 ? <>
          <clipPath id={id}><path d={inner} /></clipPath>
          <path d={inner} className={s.dark} />
          <g clipPath={`url(#${id})`}>
            {tongue && <ellipse cx="0" cy={b * 1.5 + 4} rx={w * 0.62} ry={open * 0.42} className={s.tongue} />}
            {upper && <Teeth y={-t - 14} h={14 + Math.min(11, open * 0.42)} w={w} />}
            {lower && <Teeth y={b * 1.3 - Math.min(7, open * 0.34)} h={20} w={w * 0.86} small />}
          </g>
          {shape === "v" && <g><Teeth y={-t * 0.9} h={open + 3} w={40} /><path d={`M${-w * 0.8} ${b * 0.9} C ${-w * 0.4} ${b * 0.55} ${w * 0.4} ${b * 0.55} ${w * 0.8} ${b * 0.9} C ${w * 0.4} ${low * 1.02} ${-w * 0.4} ${low * 1.02} ${-w * 0.8} ${b * 0.9} Z`} className={s.lip} /><path d={`M-26 ${b * 0.95 + 4} H26`} className={s.touch} /></g>}
        </> : <path d={`M${-w} 0 C ${-w * 0.5} 4 ${-w * 0.2} -2 0 1 C ${w * 0.2} -2 ${w * 0.5} 4 ${w} 0`} className={s.seam} />}
      </g>
    </svg>
  );
}
function Teeth({ y, h, w, small }: { y: number; h: number; w: number; small?: boolean }) {
  const each = small ? 11 : 15, n = Math.max(2, Math.round((w * 2) / each / 2) * 2);
  return <g>{Array.from({ length: n }, (_, i) => <rect key={i} x={(i - n / 2) * each} y={y} width={each - 1} height={h} rx="4" className={s.tooth} />)}</g>;
}

/* ---------- Tongue, from the side ---------- */
export type SideName = "th" | "td" | "z" | "l" | "r";
const TONGUE: Record<SideName, string> = {
  // Tip just between the teeth, body low.
  th: "M176 236 C 186 176 186 140 166 124 C 146 110 118 117 98 114 C 84 112 72 107 60 107 C 54 107 53 113 59 115 C 72 118 82 124 94 136 C 108 152 128 162 136 236 Z",
  // Flat tip on the ridge behind the top teeth.
  td: "M176 236 C 188 174 186 136 164 118 C 146 104 122 106 108 96 C 100 90 95 84 89 85 C 83 87 83 96 86 105 C 89 120 98 136 110 150 C 124 166 136 180 136 236 Z",
  // Close to the ridge, never touching.
  z: "M176 236 C 188 174 186 136 164 118 C 146 105 124 108 109 101 C 101 97 96 94 91 95 C 85 97 85 104 88 111 C 92 124 100 138 110 150 C 124 166 136 180 136 236 Z",
  // Tip on the ridge, back lifted.
  l: "M176 236 C 194 178 198 124 180 98 C 168 84 152 92 140 106 C 128 118 114 106 104 94 C 99 87 95 84 89 85 C 83 87 83 96 86 105 C 90 124 98 138 110 152 C 124 168 136 182 136 236 Z",
  // Tip up in the middle, touching nothing.
  r: "M176 236 C 190 174 190 122 168 106 C 152 97 142 112 130 110 C 122 107 120 94 113 87 C 107 82 100 87 101 96 C 103 116 104 136 112 150 C 124 166 136 180 136 236 Z",
};
export interface Spot { x: number; y: number; kind: "right" | "wrong"; text: string; tx: number; ty: number; anchor?: "start" | "middle" | "end" }
export function Side({ shape, label, voice, spots = [], air }: { shape: SideName; label: string; /** Voice on (buzz at the throat) or off. */ voice?: boolean; spots?: Spot[]; air?: boolean }) {
  return (
    <svg viewBox="0 0 260 226" className={`${s.svg} ${s.side}`} role="img" aria-label={label}>
      <path className={s.skin} d="M100 -4 C 84 6 78 20 74 36 C 70 48 52 58 38 70 C 33 75 38 80 46 80 C 52 81 53 85 50 89 C 45 94 45 101 54 104 L 54 111 C 46 114 46 123 53 127 C 57 130 54 134 53 140 C 52 154 62 166 82 168 C 104 171 112 184 112 200 L 112 236 L 270 236 L 270 -4 Z" />
      {/* nose passage, mouth and throat */}
      <path className={s.dark} d="M66 66 C 84 52 130 42 170 50 C 190 54 204 64 210 82 L 210 226 L 138 226 C 138 190 128 168 108 154 C 92 144 82 132 76 122 L 54 111 L 54 104 L 74 100 L 82 82 C 90 80 98 74 108 68 C 128 58 156 58 172 68 C 186 77 192 88 192 100 C 197 92 197 80 188 70 C 168 54 122 56 96 64 C 84 68 74 74 66 74 Z" />
      <path className={s.skin} style={{ stroke: "none" }} d="M70 76 C 84 72 92 66 104 62 C 128 54 160 54 178 66 C 188 73 194 86 192 100 C 190 88 182 76 170 70 C 152 61 128 61 110 70 C 100 76 92 82 84 84 L 76 90 L 66 88 Z" />
      <path d={TONGUE[shape]} className={s.tongue} />
      <path className={s.tooth} d="M70 84 L 82 82 C 82 91 78 100 73 106 C 69 101 68 92 70 84 Z" />
      <path className={s.tooth} d="M71 134 L 82 131 C 82 124 78 119 72 115 C 69 120 69 128 71 134 Z" />
      {air && <path className={s.air} d="M46 108 C 34 106 28 112 18 109 M46 113 C 34 114 26 119 16 117" />}
      {voice !== undefined && <g className={voice ? s.buzz : s.mute}><path d="M150 206 q 6 -7 12 0 t 12 0 t 12 0 t 12 0" /><path d="M150 216 q 6 -7 12 0 t 12 0 t 12 0 t 12 0" /></g>}
      {spots.map((p) => <g key={p.text}><path d={`M${p.x} ${p.y} L ${p.tx} ${p.ty}`} className={s.lead} />{p.kind === "right" ? <circle cx={p.x} cy={p.y} r="10" className={s.good} /> : <g className={s.bad}><circle cx={p.x} cy={p.y} r="8" /><path d={`M${p.x - 3} ${p.y - 3} l6 6 m0 -6 l-6 6`} /></g>}<text x={p.tx} y={p.ty} textAnchor={p.anchor ?? "middle"} className={s.text}>{p.text}</text></g>)}
    </svg>
  );
}

/** The paper test for p, t and k: does a strip of paper in front of the lips move? */
function Paper({ jumps, label }: { jumps: boolean; label: string }) {
  return (
    <svg viewBox="-34 40 150 110" className={s.svg} role="img" aria-label={label}>
      <path className={s.skin} d="M76 30 C 71 48 52 58 38 70 C 33 75 38 80 46 80 C 52 81 53 85 50 89 C 45 95 45 101 53 105 C 45 110 45 119 51 125 C 57 129 53 134 53 140 C 53 150 58 156 66 162 L 130 162 L 130 30 Z" />
      <path d="M53 105 q 10 2 18 0" className={s.seam} />
      {jumps ? <><path className={s.air} d="M38 98 q -10 -5 -20 -3 M38 106 h -24 M38 114 q -10 5 -20 3" /><path className={s.paper} d="M16 52 C 14 80 2 100 -20 116" /></> : <path className={s.paper} d="M22 52 C 22 80 21 104 17 128" />}
    </svg>
  );
}

/* ---------- Which drawing helps for which lesson ---------- */
export interface Figure { art: ReactNode; /** Word to listen to while looking at the drawing. */ word?: string; text: string }
export function figuresFor(id: string): Figure[] {
  const lips = (shape: LipName, label: string, word: string | undefined, text: string): Figure => ({ art: <Lips shape={shape} label={label} />, word, text });
  switch (id) {
    case "a-v-and-w": return [lips("v", "Top teeth resting on the bottom lip", "vest", "Teeth touch the lip"), lips("w", "Lips in a small tight circle, no teeth", "west", "Small circle, no teeth")];
    case "a-f-not-ph": return [lips("v", "Top teeth resting on the bottom lip", "fan", "Teeth on the lip, air keeps going"), lips("p", "Both lips closed", "pan", "Lips close and stop the air")];
    case "a-s-and-sh": return [lips("s", "Lips a little wide, teeth almost closed", "sign", "Lips wide, teeth nearly closed"), lips("sh", "Lips pushed forward", "shine", "Lips forward, tongue back")];
    case "a-puff-of-air": return [{ art: <Paper jumps label="A puff of air pushes a strip of paper away from the lips" />, word: "pay", text: "The paper jumps" }, { art: <Paper jumps={false} label="The strip of paper stays still" />, word: "bay", text: "It hardly moves" }];
    case "a-th-in-think": return [{ art: <Side shape="th" voice={false} air label="Side view: the tongue tip is between the teeth and air flows over it" spots={[{ x: 62, y: 111, kind: "right", text: "tip between the teeth", tx: 8, ty: 160, anchor: "start" }]} />, text: "Voice off. The air never stops.", word: "think" }];
    case "a-th-in-this": return [{ art: <Side shape="th" voice air label="Side view: the tongue tip is between the teeth and the throat buzzes" spots={[{ x: 62, y: 111, kind: "right", text: "tip between the teeth", tx: 8, ty: 160, anchor: "start" }]} />, text: "Same place, voice on. Feel the buzz in your throat.", word: "this" }];
    case "a-t-and-d-forward": return [{ art: <Side shape="td" label="Side view: the tongue tip touches the ridge behind the top teeth. Not the teeth, and not curled back" spots={[{ x: 90, y: 84, kind: "right", text: "ridge: English t, d", tx: 108, ty: 30 }, { x: 72, y: 100, kind: "wrong", text: "teeth: त, द", tx: 8, ty: 160, anchor: "start" }, { x: 140, y: 63, kind: "wrong", text: "curled back: ट, ड", tx: 200, ty: 48 }]} />, text: "Touch the bumpy ridge just behind your top teeth.", word: "today" }];
    case "a-z-not-j": return [{ art: <Side shape="z" voice air label="Side view: the tongue comes close to the ridge but leaves a small gap" spots={[{ x: 91, y: 90, kind: "right", text: "a small gap for the air", tx: 116, ty: 30 }]} />, text: "Close to the ridge, never touching.", word: "zero" }];
    case "a-l-at-the-end": return [{ art: <Side shape="l" voice label="Side view: the tongue tip touches the ridge and the back of the tongue is lifted" spots={[{ x: 90, y: 84, kind: "right", text: "tip on the ridge", tx: 104, ty: 30 }, { x: 170, y: 94, kind: "right", text: "back lifted", tx: 214, ty: 46 }]} />, text: "Two moves at once: tip on the ridge, back up.", word: "call" }];
    case "a-australian-r": return [{ art: <Side shape="r" voice label="Side view: the tongue tip points up in the middle of the mouth and touches nothing" spots={[{ x: 107, y: 86, kind: "right", text: "tip up, touching nothing", tx: 124, ty: 30 }]} />, text: "Tip up, but no tap. Lips a little forward.", word: "right" }];
    case "a-ship-or-sheep": return [lips("ship", "Relaxed, slightly open lips", "ship", "Short and loose"), lips("sheep", "Lips spread wide", "sheep", "Spread and long")];
    case "a-bed-or-bad": return [lips("bed", "Mouth open about one finger", "bed", "One finger open"), lips("bad", "Mouth open about two fingers, lips spread", "bad", "Two fingers, jaw down")];
    case "a-cat-or-cut": return [lips("bad", "Wide open mouth, lips spread", "cat", "Lips go wide"), lips("cut", "Open mouth, relaxed lips", "cut", "Relaxed and very short")];
    case "a-pot-or-port": return [lips("pot", "Open mouth, slightly rounded", "pot", "Open and short"), lips("port", "Small, tight circle", "port", "Tight circle, hold it")];
    case "a-full-or-fool": return [lips("full", "Lips a little round and relaxed", "full", "Short and relaxed"), lips("fool", "Tight round lips", "fool", "Tighter and longer")];
    case "a-vowel-in-work": return [lips("work", "Flat, relaxed lips", "work", "Flat lips, tongue in the middle, one long sound")];
    case "a-schwa": return [lips("uh", "Relaxed mouth, a little open", "about", "Everything relaxed: a tiny, quick uh")];
    case "a-vowel-in-day": return [lips("bad", "Open mouth", undefined, "Start open"), lips("sheep", "Lips spread, nearly closed", "day", "Glide up to ee")];
    case "a-vowel-in-go": return [lips("uh", "Relaxed mouth, a little open", undefined, "Start with a relaxed uh"), lips("fool", "Tight round lips", "go", "Glide to a round oo")];
    case "a-vowel-in-price": return [lips("ah", "Mouth wide open", undefined, "Start wide with ah"), lips("sheep", "Lips spread, nearly closed", "price", "Glide up to ee")];
    default: return [];
  }
}
