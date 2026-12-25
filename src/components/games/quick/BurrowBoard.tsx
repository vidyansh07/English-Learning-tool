"use client";
import type { CSSProperties } from "react";
import { Icon } from "@/components/ui";
import { markGuess, TRIES, type Mark } from "./burrow";
import s from "./burrow.module.css";

export const MARK_TEXT: Record<Mark, string> = { right: "right place", near: "in the word, wrong place", no: "not in the word" };
const spoken = (g: string, word: string) => markGuess(g, word).map((m, i) => `${g[i]!.toUpperCase()}: ${MARK_TEXT[m]}`).join(", ");

/** Six tunnels under the grass. Each guess digs one level deeper. */
export function BurrowBoard({ word, guesses, draft, nudge }: { word: string; guesses: string[]; draft: string; /** Changes when a guess is too short, to shake the row. */ nudge: number }) {
  return (
    <div className={s.burrow} style={{ "--n": word.length } as CSSProperties}>
      <Grass />
      <ol className={s.rows} aria-label="Your guesses">
        {Array.from({ length: TRIES }, (_, r) => {
          const guess = guesses[r], now = r === guesses.length && guesses.at(-1) !== word, letters = guess ?? (now ? draft : ""), marks = guess ? markGuess(guess, word) : null;
          return (
            <li key={r} className={s.row} style={{ "--depth": r } as CSSProperties} data-now={now || undefined} aria-label={guess ? `Guess ${r + 1}. ${spoken(guess, word)}` : now ? `Guess ${r + 1}: ${draft ? draft.toUpperCase().split("").join(" ") : "empty"}` : `Guess ${r + 1}: not used`}>
              <span key={now ? nudge : 0} className={s.tiles} data-nudge={(now && nudge > 0) || undefined} aria-hidden="true">
                {Array.from({ length: word.length }, (_, i) => <span key={i} className={s.tile} data-mark={marks?.[i]} data-on={letters[i] ? "" : undefined} style={{ "--i": i } as CSSProperties}><span>{letters[i]}</span>{marks?.[i] === "right" && <span className={s.badge}><Icon name="check" size={12} /></span>}{marks?.[i] === "near" && <span className={s.badge}><Icon name="shuffle" size={12} /></span>}</span>)}
              </span>
            </li>);
        })}
      </ol>
    </div>
  );
}
const Grass = () => <svg viewBox="0 0 348 22" preserveAspectRatio="none" className={s.grass} aria-hidden="true"><path d="M0 22V12q8-1 12-10 3 9 9 9 5-3 7-8 3 8 10 9 9 1 14-6 3 7 10 7 8 0 11-11 4 11 12 11 9 0 13-7 3 7 11 7 8 1 12-9 4 9 12 9 8 0 12-6 4 6 12 6 9 0 12-11 4 11 13 11 8 0 12-8 4 8 12 8 8 0 11-6 4 6 12 6 9 0 13-10 4 10 12 10 9 0 13-7 4 7 12 7 8 0 12-9 4 9 12 9 9 0 12-6 4 6 12 6 8 0 12-9 3 9 10 10V22z" fill="var(--gum)" /></svg>;

const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
export function BurrowKeys({ marks, onKey, off }: { marks: Record<string, Mark>; onKey: (k: string) => void; off: boolean }) {
  return (
    <div className={s.keys} role="group" aria-label="Keyboard">
      {ROWS.map((row, r) => (
        <div key={row} className={s.keyRow}>
          {r === 2 && <button type="button" className={`${s.key} ${s.wideKey}`} disabled={off} onClick={() => onKey("Enter")}>Enter</button>}
          {[...row].map((k) => <button key={k} type="button" className={s.key} data-mark={marks[k]} disabled={off} aria-label={marks[k] ? `${k.toUpperCase()}, ${MARK_TEXT[marks[k]!]}` : k.toUpperCase()} onClick={() => onKey(k)}>{k}</button>)}
          {r === 2 && <button type="button" className={`${s.key} ${s.wideKey}`} disabled={off} aria-label="Delete the last letter" onClick={() => onKey("Backspace")}><Icon name="back" size={22} /></button>}
        </div>))}
    </div>
  );
}
