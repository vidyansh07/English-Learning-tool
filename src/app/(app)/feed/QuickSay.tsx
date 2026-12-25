"use client";
/** A quick mic check on one line: say it, see which words came through. */
import { useEffect, useRef, useState } from "react";
import { useKeys } from "@/components/games/quick/hooks";
import { Button, IconButton, SayButton } from "@/components/ui";
import { matchSpeech, tokens, type SpeechMatch } from "@/engine/text";
import { useAi } from "@/lib/ai";
import { playSound } from "@/lib/sfx";
import { problemText, useListen, type Heard } from "@/lib/speech/listen";
import s from "./feed.module.css";

export function QuickSay({ text, secret, onScore, onClose }: { text: string; /** Do not show the line before it is said. */ secret?: boolean; onScore: (score: number, ms: number) => void; onClose: () => void }) {
  const ai = useAi(), mic = useListen({ aiReady: ai.speech, record: false });
  const [result, setResult] = useState<SpeechMatch | null>(null), begun = useRef(false), busy = useRef(false), changed = useRef({ text: "", at: 0 });
  useKeys(true, (e) => { if (e.key === "Escape") onClose(); });
  const need = tokens(text).length, max = Math.max(6, need * 0.75 + 4);

  const hand = async (result: Promise<Heard>) => {
    if (busy.current) return;
    busy.current = true;
    const heard = await result;
    busy.current = false;
    if (!heard.text) return;
    const m = matchSpeech(text, heard.text);
    setResult(m); onScore(m.score, heard.seconds * 1000);
    playSound(m.score >= 0.8 ? "right" : "tap");
  };
  const finish = () => hand(mic.stop());
  const start = () => { setResult(null); changed.current = { text: "", at: 0 }; void mic.start(); };
  useEffect(() => { if (begun.current || mic.mode === "none") return; begun.current = true; void mic.start(); }, [mic]);
  useEffect(() => () => { begun.current = false; }, []); // strict mode mounts twice, and leaving closed the first microphone
  // Stop by itself: all words are there, or it went quiet, or time is up.
  useEffect(() => {
    if (mic.state !== "listening") return;
    const c = changed.current;
    if (mic.live !== c.text) { c.text = mic.live; c.at = mic.seconds; }
    const quiet = mic.seconds - c.at, enough = tokens(mic.live).length >= need;
    if (mic.seconds >= max || (mic.live && quiet > (enough ? 0.9 : 2.4))) void finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mic.live, mic.seconds, mic.state]);

  const clear = result?.marks.filter((m) => m.status === "ok").length ?? 0, listening = mic.state === "listening";
  const missed = result?.marks.filter((m) => m.status !== "ok").map((m) => m.word) ?? [];
  return (
    <div className={s.quick} role="dialog" aria-label="Say it">
      <div className="between"><h3>{result ? (missed.length ? `${clear} of ${result.marks.length} words came through` : "Every word came through") : listening ? "Say it now" : mic.kept ? "I stopped listening" : mic.problem ? "That did not work" : mic.mode === "none" && !ai.checking ? "No speech-to-text here" : "Opening the microphone"}</h3><IconButton name="x" label="Close" onClick={onClose} /></div>
      {result ? <p className={s.marks}>{result.marks.map((m, i) => <span key={i} data-is={m.status}>{m.word}<span className="sr">{m.status === "ok" ? "" : m.status === "close" ? " (nearly)" : " (not heard)"}</span></span>)}</p> : secret ? <p className="muted">From memory. The line appears when you finish.</p> : <p className={s.read}>{text}</p>}
      <div role="status">
        {result && <p className="small muted">{missed.length ? `Try again and slow down on "${missed[0]}".` : "Now say it once more without looking."}</p>}
        {!result && mic.problem && <><p className="small">{problemText(mic)}</p>{mic.live && <p className="small muted">I heard: {mic.live}</p>}</>}
        {!result && mic.mode === "none" && !ai.checking && <p className="small">Say it aloud anyway: listen once, then copy the voice.</p>}
        {mic.asking && <p className="small">Your browser is asking about the microphone. Choose Allow.</p>}
        {listening && <p className="small muted">{mic.live || "Listening. It stops by itself."}</p>}
        {mic.state === "thinking" && <p className="small muted">Checking your words.</p>}
      </div>
      {!result && mic.state === "idle" && mic.kept && <Button wide icon={mic.kept === "words" ? "check" : "refresh"} onClick={() => void hand(mic.reuse())}>{mic.kept === "words" ? "Check these words" : "Send it again"}</Button>}
      <div className="row">
        {listening ? <Button wide colour="bottlebrush" icon="stop" onClick={() => void finish()}>Stop</Button> : mic.mode !== "none" && (result || mic.problem) && <Button wide colour={mic.kept ? "quiet" : undefined} icon="mic" onClick={start}>Say it again</Button>}
        {!listening && (result || !secret) && <SayButton text={text} slow />}
      </div>
    </div>
  );
}
