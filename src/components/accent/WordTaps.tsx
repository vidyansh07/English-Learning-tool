"use client";
import { useState } from "react";
import { Icon } from "@/components/ui";
import { speak } from "@/lib/speech/tts";
import s from "./sound-page.module.css";

/** Tap a word to hear it. */
export function WordTaps({ words }: { words: string[] }) {
  const [now, setNow] = useState("");
  return <ul className={s.words}>{words.map((w) => <li key={w}><button type="button" className={`${s.word} ${now === w ? s.now : ""}`} aria-label={`Hear ${w}`} onClick={async () => { setNow(w); await speak(w); setNow((x) => (x === w ? "" : x)); }}><Icon name="volume" size={18} />{w}</button></li>)}</ul>;
}
