"use client";
/** say: listen, repeat, and see which words the browser understood. Two tries, the better one counts. */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Button, Icon, Notice, SayButton } from "@/components/ui";
import { matchSpeech, tokens, type SpeechMatch } from "@/engine/text";
import { PASS } from "@/engine/types";
import { useAi } from "@/lib/ai";
import { useListen, type Heard } from "@/lib/speech/listen";
import { MicNote } from "@/lib/speech/MicNote";
import { playClip, stopSpeaking } from "@/lib/speech/tts";
import { useSettings } from "@/store/store";
import { alignMarks, Legend, MarkedText, useVoice, cx, type ViewProps } from "../parts";
import s from "../exercise.module.css";

interface Try { /** The reading that fits best: an amount can be said in two ways. */ text: string; match: SpeechMatch; heard: string; url?: string }
/** "$1,200,000" is right as "one million two hundred thousand dollars" and as "one point two million dollars". */
const closest = (readings: string[], heard: string) => readings.map((text) => ({ text, match: matchSpeech(text, heard) })).reduce((a, b) => (b.match.score > a.match.score ? b : a));

export function SayView({ ex, commit, skip, locked }: ViewProps<"say">) {
  const { noAudio, noMic } = useSettings(), ai = useAi();
  const amount = /^\$[\d,.]+$/.test(ex.text); // reading the number is the task, so do not say it first
  const voice = useVoice(ex.text, !noAudio && !noMic && !amount);
  const l = useListen({ aiReady: ai.speech });
  const [tries, setTries] = useState<Try[]>([]);
  const busy = useRef(false), last = useRef({ text: "", at: 0 });
  const readings = amount && ex.tip ? [ex.text, ex.tip] : [ex.text];
  const length = Math.max(...readings.map((x) => tokens(x).length)), best = tries.reduce<Try | null>((a, b) => (a && a.match.score >= b.match.score ? a : b), null), latest = tries.at(-1);
  const deaf = noMic || (l.mode === "none" && !ai.checking);

  const hand = async (result: Promise<Heard>) => {
    if (busy.current) return;
    busy.current = true;
    const heard = await result;
    busy.current = false;
    if (!heard.text.trim()) return; // nothing heard is not a try
    const now: Try = { ...closest(readings, heard.text), heard: heard.text, url: heard.audioUrl }, all = [...tries, now];
    setTries(all);
    const top = all.reduce((a, b) => (b.match.score > a.match.score ? b : a));
    if (now.match.score >= PASS || all.length === 2) commit(top.match.score, top.heard);
  };
  const finish = () => hand(l.stop());
  const start = () => { last.current = { text: "", at: 0 }; void l.start(); };
  // "I can't speak now" while the microphone is on: close it, the answer is on the screen.
  const { cancel } = l;
  useEffect(() => { if (locked) cancel(); }, [locked, cancel]);
  // Stop by itself: the sentence is complete, the learner has gone quiet, or it takes far too long.
  useEffect(() => {
    if (l.state !== "listening") return;
    if (l.live !== last.current.text) last.current = { text: l.live, at: l.seconds };
    const quiet = l.live ? l.seconds - last.current.at : 0, whole = l.live && closest(readings, l.live).match.score > 0.98;
    if ((whole && quiet > 0.5) || quiet > 2.4 || l.seconds > 8 + length * 0.9) void finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [l.live, l.seconds, l.state]);

  const on = l.state === "listening", shown = locked ? best : latest, words = shown ? alignMarks(shown.text, shown.match.marks) : [], quietNow = on || l.state === "starting";
  const status = on ? (l.live || "Listening…") : l.state === "thinking" ? "Checking the words…" : l.state === "starting" ? (l.asking ? "Your browser is asking about the microphone. Choose Allow." : "Opening the microphone…") : l.kept && l.live ? `I heard: ${l.live}` : latest ? "Tap to try once more" : "Tap and say it";
  return (
    <>
      <div className={s.mid}>
        <div className={s.paper}>
          {shown && !on ? <>{shown.text !== ex.text && <p className="muted num">{ex.text}</p>}<MarkedText text={shown.text} marks={shown.match.marks} /></> : <p className={s.marks}><Focus text={ex.text} word={ex.focus} /></p>}
          <div className={s.paperFoot}>
            <span className="row" style={{ gap: 0, marginLeft: -8, opacity: quietNow ? 0.4 : 1 }} inert={quietNow}>{(!amount || shown) && <SayButton text={readings.at(-1)!} slow label="Hear it" size={26} />}{shown?.url && <PlayMine url={shown.url} />}</span>
            {shown && !on && <strong className="num" style={{ whiteSpace: "nowrap" }}>{words.filter((w) => w.status === "ok").length} of {words.length}<span className="sr"> words came through</span></strong>}
          </div>
          {shown && !on && shown.match.score < 1 && <><Legend marks={shown.match.marks} close="was unclear" missing="was not heard" /><p className={s.heard}>I heard: {shown.heard}</p></>}
        </div>
        {ex.tip && (!amount || shown) && !locked && <p className="muted">{amount ? `Say: ${ex.tip}.` : ex.tip}</p>}
        {voice.state === "none" && !locked && !noAudio && <p className="muted small">This device has no English voice, so read the line yourself.</p>}
      </div>
      {!locked && (
        <div className={s.low}>
          <MicNote mic={l} use="Check these words" onUse={(asIs) => void hand(l.reuse(asIs))} />
          {deaf ? <Notice colour="reef" icon="mic">{noMic ? "The microphone is off in your settings." : "This browser cannot turn speech into text."} Say the line aloud twice, then go on. Nothing is marked wrong.</Notice>
            : <div className={s.micRow}><button type="button" className={cx(s.mic, on && s.micOn)} style={{ "--level": l.level } as CSSProperties} aria-label={on ? "Stop and check" : "Start speaking"} disabled={l.state === "starting" || l.state === "thinking" || l.mode === "none"} onClick={() => { if (!on) start(); else if (!l.tooSoon()) void finish(); }}><Icon name={on ? "stop" : "mic"} size={34} /></button><p className="grow" style={{ fontWeight: 600 }} role={on ? undefined : "status"}>{status}</p></div>}
          {latest && !on && !deaf && <Button colour="quiet" wide onClick={() => commit(best!.match.score, best!.heard)}>Keep this one and go on</Button>}
          <div className={s.quietRow}><Button colour={deaf ? undefined : "plain"} size={deaf ? "big" : "small"} wide={deaf} onClick={skip}>{deaf ? "Go on without a score" : "I can't speak now"}</Button></div>
          {!deaf && <p className="center muted small">This checks which words your browser understood. It is not an accent score.</p>}
        </div>
      )}
    </>
  );
}

function Focus({ text, word }: { text: string; word?: string }) {
  const i = word ? text.indexOf(word) : -1;
  return i < 0 ? <>{text}</> : <>{text.slice(0, i)}<strong className={s.focusWord}>{word}</strong>{text.slice(i + word!.length)}</>;
}
function PlayMine({ url }: { url: string }) {
  useEffect(() => stopSpeaking, []);
  return <Button colour="plain" size="small" icon="user" onClick={() => void playClip(url)}>My voice</Button>;
}
