"use client";
import { Icon } from "@/components/ui";
import { speak } from "@/lib/speech/tts";
import { figuresFor } from "./Mouth";
import s from "./mouth.module.css";

/** The drawings for one lesson, or nothing when words explain it better. Tap a drawing to hear its word. */
export function MouthFigures({ id }: { id: string }) {
  const list = figuresFor(id);
  if (!list.length) return null;
  return (
    <div className={list.length === 1 ? s.one : s.row}>
      {list.map((f) => f.word
        ? <button key={f.text} type="button" className={s.figure} aria-label={`Hear ${f.word}. ${f.text}`} onClick={() => void speak(f.word!)}>{f.art}<span className={s.word}><Icon name="volume" size={20} />{f.word}</span><span>{f.text}</span></button>
        : <div key={f.text} className={s.figure}>{f.art}<span>{f.text}</span></div>)}
    </div>
  );
}
