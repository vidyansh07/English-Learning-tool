"use client";
/** The script as big, speakable words. Words fade, light up as you say them, and show what was heard. */
import { memo } from "react";
import m from "./memory.module.css";
import type { Look, Mark, Word } from "./script";

export interface LinesProps {
  words: Word[];
  look: (w: Word) => Look;
  /** Words heard so far. */
  lit?: Set<number>;
  /** Shown after speaking. Opens every gap. */
  marks?: Map<number, Mark>;
  /** Gaps the learner opened. */
  open?: Set<number>;
  onOpen?: (i: number) => void;
  /** Word the voice is reading now. */
  now?: number;
  /** Colour the power words and the small words, for the reading round. */
  teach?: boolean;
}
const SAID: Record<Mark, string> = { ok: m.ok!, close: m.close!, missing: m.missed! };

export const Lines = memo(function Lines({ words, look, lit, marks, open, onOpen, now, teach }: LinesProps) {
  return (
    <p className={m.lines}>
      {words.map((w) => {
        const mark = marks?.get(w.i), said = lit?.has(w.i), as = marks || said || open?.has(w.i) ? "show" : look(w);
        const cls = [m.word, mark && SAID[mark], !marks && said && m.lit, now === w.i && m.now, teach && w.kind === "power" && m.power, teach && w.kind === "small" && m.small].filter(Boolean).join(" ");
        const letter = w.core[0] ?? "";
        return (
          <span key={w.i}>
            {w.para && <><br /><span className={m.para} /></>}
            {w.pre}
            {as === "show" ? <span className={cls}>{w.core}{mark === "missing" && <span className="sr"> (not heard)</span>}</span>
              : as === "letter" ? <span className={m.letter}>{letter}<span className={m.rest} aria-hidden="true">{w.core.slice(1)}</span></span>
              : onOpen ? <button type="button" className={`${m.gap} ${w.kind === "small" ? m.gapSmall : ""}`} aria-label="Hidden word. Show it" onClick={() => onOpen(w.i)}><span aria-hidden="true">{w.core}</span></button>
              : <span className={`${m.gap} ${w.kind === "small" ? m.gapSmall : ""}`}><span aria-hidden="true">{w.core}</span></span>}
            {w.post}{" "}
          </span>
        );
      })}
    </p>
  );
});

/** Which word is being read aloud, from the letter position the speech engine reports. */
export function wordAt(words: Word[], char: number): number | undefined {
  if (char < 0) return undefined;
  let at = 0;
  for (const w of words) { at += w.pre.length + w.core.replace(/\bNDIS\b/, "N D I S").replace(/\bSaaS\b/, "sass").length + w.post.length + 1; if (char < at) return w.i; }
  return undefined;
}
export const sayText = (words: Word[]) => words.map((w) => `${w.pre}${w.core}${w.post}`).join(" ");
