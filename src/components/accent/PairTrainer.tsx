"use client";
import Link from "next/link";
import { useState } from "react";
import { Icon, Notice, Segmented } from "@/components/ui";
import type { SoundLesson } from "@/content/schema";
import { speak } from "@/lib/speech/tts";
import { useSettings } from "@/store/store";
import { EarQuiz } from "./EarQuiz";
import { SayPairs } from "./SayPairs";
import s from "./trainer.module.css";

type Mode = "hear" | "quiz" | "say";
/** Two words, one small difference: hear them, test your ear, then say them. */
export function PairTrainer({ lesson }: { lesson: SoundLesson }) {
  const [mode, setMode] = useState<Mode>("hear"), { noMic, noAudio } = useSettings(), [now, setNow] = useState("");
  const play = async (w: string) => { setNow(w); await speak(w); setNow((x) => (x === w ? "" : x)); };
  const pairs = lesson.pairs;
  return (
    <section className={s.trainer} aria-labelledby="pairs">
      <div className="stack-s"><h2 id="pairs">Two words, one small difference</h2><p className="muted">First your ear, then your mouth.</p></div>
      <Segmented<Mode> label="How to practise" value={mode} onChange={setMode} options={[{ value: "hear", label: "Hear them" }, { value: "quiz", label: "Ear quiz" }, { value: "say", label: "Say them" }]} />
      {mode === "hear" && <ul className={s.pairs}>{pairs.map((p) => <li key={p.a + p.b} className={s.pair}>{[p.a, p.b].map((w) => <button key={w} type="button" className={`${s.half} ${now === w ? s.playing : ""}`} onClick={() => void play(w)} aria-label={`Hear ${w}`}><Icon name="volume" size={20} />{w}</button>)}</li>)}</ul>}
      {mode === "quiz" && (noAudio ? <Notice>Listening is off in your <Link href="/settings">settings</Link>. Turn it on when you have sound, and the ear quiz opens.</Notice> : <EarQuiz lesson={lesson} onSay={() => setMode("say")} />)}
      {mode === "say" && (noMic ? <Notice>The microphone is off in your <Link href="/settings">settings</Link>. Turn it on when you can speak aloud.</Notice> : <SayPairs lesson={lesson} />)}
    </section>
  );
}
