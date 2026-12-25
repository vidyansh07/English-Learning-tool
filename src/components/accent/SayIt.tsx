"use client";
/**
 * Say a sentence, see which words speech-to-text understood, then compare your voice with the model.
 * Works in steps down: live words, words after recording (Whisper), recording only, or listening only.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { Button, Icon, IconButton, Notice } from "@/components/ui";
import type { ExerciseOf } from "@/engine/types";
import { matchSpeech } from "@/engine/text";
import { useAi } from "@/lib/ai";
import { playSound } from "@/lib/sfx";
import { canRecord, PROBLEM_TEXT, useListen, type Heard } from "@/lib/speech/listen";
import { MicNote } from "@/lib/speech/MicNote";
import { playClip, speak, stopSpeaking } from "@/lib/speech/tts";
import { useSettings, useStore } from "@/store/store";
import { useVoice } from "./useVoice";
import { WordMarks } from "./WordMarks";
import s from "./voice.module.css";

interface Props {
  text: string;
  /** The matching exercise from the makers, so the result counts. Without it nothing is saved. */
  exercise?: ExerciseOf<"say">;
  /** Saved as the game name. */
  game: string;
  onScore?: (score: number) => void;
  /** Hide the big sentence when the screen already shows it. It still appears with marks after speaking. */
  quietText?: boolean;
}

export function SayIt({ text, exercise, game, onScore, quietText }: Props) {
  const ai = useAi(), { noMic } = useSettings(), save = useStore((st) => st.answer);
  const l = useListen({ aiReady: ai.speech }), mine = useVoice(15);
  const [result, setResult] = useState<{ heard: string; score: number; url?: string } | null>(null), [playing, setPlaying] = useState<"model" | "me" | null>(null);
  const best = useRef(-1), finishing = useRef(false);
  const [canTape, setCanTape] = useState(false);
  useEffect(() => { setCanTape(canRecord()); return stopSpeaking; }, []);

  const hand = async (heard: Promise<Heard>) => {
    if (finishing.current) return;
    finishing.current = true;
    const h = await heard;
    finishing.current = false;
    if (!h.text) return;
    const { score } = matchSpeech(text, h.text);
    setResult({ heard: h.text, score, url: h.audioUrl });
    playSound(score >= 0.8 ? "right" : "tap");
    // The first try counts, then only a better one, so repeating is never punished.
    if (exercise && score > best.current) save(exercise, { score, ms: h.seconds * 1000 }, { game });
    if (score > best.current) onScore?.(score);
    best.current = Math.max(best.current, score);
  };
  const finish = () => hand(l.stop());
  // Stop by itself once every word was heard, or after a long wait.
  useEffect(() => {
    if (l.state !== "listening") return;
    if (l.seconds > 20) { void finish(); return; }
    if (l.live && matchSpeech(text, l.live).score === 1) { const t = setTimeout(() => void finish(), 500); return () => clearTimeout(t); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [l.live, l.state, l.seconds > 20]);

  const playModel = async (rate?: number) => { setPlaying("model"); const r = await speak(text, rate ? { rate } : {}); setPlaying((p) => (p === "model" ? null : p)); return r; };
  const playMe = async (url: string) => { setPlaying("me"); await playClip(url); setPlaying((p) => (p === "me" ? null : p)); };
  const both = async (url: string) => { if ((await playModel()) !== "stopped") await playMe(url); };

  const busy = l.state === "listening", waiting = l.state === "starting" || l.state === "thinking";
  const words = l.mode !== "none", url = result?.url ?? mine.url, taping = mine.state === "recording";
  const still = l.state === "starting" || mine.state === "starting" || taping; // the voice waits while a microphone is on
  const begin = () => { mine.clear(); setResult(null); void l.start(); };

  return (
    <div className={s.box}>
      {result ? <WordMarks target={text} heard={result.heard} /> : busy || l.kept || !quietText ? <WordMarks target={text} heard={busy || l.kept ? l.live : ""} live /> : null}
      <div aria-live="polite" className={s.heard}>
        {result && <><p><strong>{line(result.score)}</strong></p>{result.score < 1 && <p className="muted">The browser wrote: “{result.heard}”. Tap a marked word to hear it.</p>}</>}
      </div>
      <div className={s.actions}>
        {busy
          ? <Button colour="bottlebrush" wide icon="stop" onClick={() => { if (!l.tooSoon()) void finish(); }}>Stop and check <span className={s.meter} style={{ "--level": l.level } as CSSProperties} aria-hidden="true" /></Button>
          : <>
            <Button colour="reef" icon="volume" disabled={still} onClick={() => void playModel()}>{playing === "model" ? "Playing" : "Listen"}</Button>
            <IconButton name="turtle" label="Play slowly" className={s.turtle} disabled={still} onClick={() => void playModel(0.6)} />
            {!noMic && words && <Button icon="mic" className={s.main} disabled={waiting || taping} onClick={begin}>{l.state === "thinking" ? "Checking" : l.state === "starting" ? "Opening mic" : result ? "Say it again" : "Say it"}</Button>}
            {!noMic && (!words || (result && !result.url)) && canTape && <Button colour={words ? "quiet" : undefined} className={words ? undefined : s.main} icon={taping ? "stop" : "mic"} disabled={waiting || mine.state === "starting"} onClick={() => (taping ? mine.stop() : void mine.start())}>{taping ? "Stop recording" : mine.url ? "Record again" : "Record my voice"}</Button>}
          </>}
      </div>
      {url && !busy && !taping && <div className={s.compare}><Button colour="quiet" size="small" icon="headphones" onClick={() => void both(url)}>Hear both</Button><Button colour="quiet" size="small" icon="play" onClick={() => void playMe(url)}>{playing === "me" ? "Playing you" : "Only me"}</Button></div>}
      {l.asking && <p className="muted small" role="status">Your browser is asking about the microphone. Choose Allow.</p>}
      <MicNote mic={l} use="Check these words" onUse={(asIs) => void hand(l.reuse(asIs))} />
      {mine.problem && !l.problem && !busy && <Notice colour="bottlebrush">{PROBLEM_TEXT[mine.problem]}</Notice>}
      {noMic ? <p className="muted small"><Icon name="mic" size={16} style={{ display: "inline", verticalAlign: "-3px" }} /> The microphone is off in your <Link href="/settings">settings</Link>. Listen and say it quietly.</p>
        : !words && !ai.checking && <p className="muted small">This browser cannot check your words. {canTape ? "Record yourself, then compare the two voices by ear." : "Listen, then copy the voice aloud."}</p>}
    </div>
  );
}
const line = (score: number) => (score === 1 ? "Every word came through." : score >= 0.8 ? "Clear. Only small gaps." : score >= 0.5 ? "Most of it came through. Work on the marked words." : "Hard to follow this time. Listen once more and slow down.");
