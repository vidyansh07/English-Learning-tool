"use client";
/** A sentence with each word marked by what speech-to-text heard. Tap a word to hear it. */
import { Icon } from "@/components/ui";
import { matchSpeech, tokens, type WordMark } from "@/engine/text";
import { speak } from "@/lib/speech/tts";
import s from "./voice.module.css";

export interface ShownWord { text: string; status: WordMark["status"]; heard?: string }

/** Fold marks (which split "we've" and "$2,400" into parts) back onto the words as written. */
export function wordsWithMarks(target: string, marks: WordMark[]): ShownWord[] {
  const written = target.match(/per cent[.,!?;:]?|\S+/gi) ?? [], out: ShownWord[] = [];
  let at = 0;
  for (const text of written) {
    const n = tokens(text).length, mine = marks.slice(at, at + n);
    at += n;
    if (!n && out.length) { out.at(-1)!.text += ` ${text}`; continue; }
    const worst = mine.find((m) => m.status === "missing") ?? mine.find((m) => m.status === "close");
    out.push({ text, status: worst?.status ?? "ok", heard: worst?.heard });
  }
  // The two ways of cutting words disagree: show the plain marks instead of wrong ones.
  return at === marks.length ? out : marks.map((m) => ({ text: m.word, status: m.status, heard: m.heard }));
}

/** While speaking: words light up as they are heard. After: every word has a mark. */
export function WordMarks({ target, heard, live }: { target: string; heard: string; live?: boolean }) {
  const words = wordsWithMarks(target, matchSpeech(target, heard).marks);
  if (live) return <p className={s.sentence}>{words.map((w, i) => <span key={i} className={`${s.word} ${heard && w.status === "ok" ? s.lit : ""}`}>{w.text} </span>)}</p>;
  return (
    <p className={s.sentence}>
      {words.map((w, i) => <button key={i} type="button" className={`${s.word} ${s[w.status]}`} onClick={() => void speak(w.text)} aria-label={`${w.text}: ${w.status === "ok" ? "clear" : w.status === "close" ? `nearly, heard as ${w.heard}` : w.heard ? `heard as ${w.heard}` : "not heard"}. Play it.`}>{w.text}{w.status !== "ok" && <Icon name={w.status === "close" ? "wave" : "x"} size={15} />}</button>)}
    </p>
  );
}
