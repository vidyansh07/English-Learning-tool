"use client";
/**
 * The microphone. Handles live words, recording, Whisper and typing, so games only receive the result.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Button, Icon, TextArea } from "@/components/ui";
import { useAi } from "@/lib/ai";
import { useListen, type Heard } from "@/lib/speech/listen";
import { MicNote } from "@/lib/speech/MicNote";
import { mentions } from "@/engine/text";
import { useSettings } from "@/store/store";
import s from "./talk.module.css";

export interface Spoken extends Heard { typed: boolean }
export interface TalkBoxProps {
  onDone: (spoken: Spoken) => void;
  /** Counts down and stops by itself. Without it, the timer counts up. */
  maxSeconds?: number;
  /** Words to tick while speaking. */
  targets?: string[];
  /** Runs on every change while speaking; return "stop" to end the round (used by Filler Free and Taboo). */
  onLive?: (text: string, seconds: number) => void | "stop";
  autoStart?: boolean;
  /** Shown under the mic before starting. */
  startLabel?: string;
  /** Hide typing when a game only makes sense by voice. */
  voiceOnly?: boolean;
  disabled?: boolean;
}
export const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;

export function TalkBox({ onDone, maxSeconds, targets, onLive, autoStart, startLabel = "Tap and speak", voiceOnly, disabled }: TalkBoxProps) {
  const ai = useAi(), { noMic } = useSettings();
  const l = useListen({ aiReady: ai.speech });
  const [typing, setTyping] = useState(false), [draft, setDraft] = useState("");
  const typedAt = useRef(0), finishing = useRef(false), done = useRef(onDone), watch = useRef(onLive);
  done.current = onDone; watch.current = onLive;

  const hand = async (result: Promise<Heard>) => {
    if (finishing.current) return;
    finishing.current = true;
    const heard = await result;
    finishing.current = false;
    if (heard.text.trim()) done.current({ ...heard, typed: false });
  };
  const finish = () => hand(l.stop());
  useEffect(() => {
    if (l.state !== "listening") return;
    if (maxSeconds && l.seconds >= maxSeconds) void finish();
    else if (watch.current?.(l.live, l.seconds) === "stop") void finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [l.seconds, l.live, l.state]);
  const begun = useRef(false);
  useEffect(() => { if (autoStart && !begun.current && l.mode !== "none" && !noMic) { begun.current = true; void l.start(); } }, [autoStart, l, noMic]);
  useEffect(() => () => { begun.current = false; }, []); // strict mode mounts twice, and leaving closed the first microphone

  const showTyping = !voiceOnly && (typing || noMic || (l.mode === "none" && !ai.checking));
  const said = showTyping ? draft : l.live;
  const list = targets && <div className={s.targets} aria-label="Words to use">{targets.map((t) => { const hit = mentions(said, t); return <span key={t} className={`${s.target} ${hit ? s.hit : ""}`}>{hit && <Icon name="check" size={18} />}{t}{hit && <span className="sr"> (used)</span>}</span>; })}</div>;

  if (showTyping) return (
    <form className={s.box} onSubmit={(e) => { e.preventDefault(); if (draft.trim()) onDone({ text: draft.trim(), seconds: Math.max(5, (Date.now() - (typedAt.current || Date.now())) / 1000), typed: true }); }}>
      {list}
      <div style={{ width: "100%" }}><TextArea label="Type what you would say" value={draft} onChange={(e) => { typedAt.current ||= Date.now(); setDraft(e.target.value); watch.current?.(e.target.value, 0); }} hint="Write it the way you speak. Speaking scores need the microphone." disabled={disabled} /></div>
      <div className="row-wrap"><Button type="submit" disabled={!draft.trim() || disabled}>Check it</Button>{l.mode !== "none" && !noMic && <Button colour="plain" icon="mic" onClick={() => setTyping(false)}>Use the microphone</Button>}</div>
    </form>
  );
  const busy = l.state === "listening", kept = l.state === "idle" ? l.kept : null;
  const left = maxSeconds ? Math.max(0, maxSeconds - l.seconds) : l.seconds, over = Boolean(kept && maxSeconds && left < 2);
  const tap = () => { if (busy) { if (!l.tooSoon()) void finish(); } else void (kept ? l.resume() : l.start()); };
  const status = busy ? (l.refused ? "I am listening. Finish first, then play the voice." : l.mode === "record" && l.live ? "Still recording. The rest of your words appear when you finish." : "Listening. Tap to finish.")
    : l.state === "thinking" ? "Turning your voice into text…" : l.state === "starting" ? (l.asking ? "Your browser is asking about the microphone. Choose Allow." : "Opening the microphone…")
    : over ? "Your time is up." : kept ? "Tap the mic to keep talking." : startLabel;
  return (
    <div className={s.box}>
      {list}
      <span className={s.time} role="timer" aria-label={maxSeconds ? "Time left" : "Time"}>{clock(busy || kept ? (maxSeconds ? Math.ceil(left) : left) : (maxSeconds ?? 0))}</span>
      <button type="button" className={`${s.mic} ${busy ? s.on : ""}`} style={{ "--level": l.level } as CSSProperties} disabled={disabled || over || l.state === "thinking" || l.state === "starting"} aria-label={busy ? "Stop and check" : "Start speaking"} onClick={tap}><Icon name={busy ? "stop" : "mic"} size={48} /></button>
      <span className="muted center" role="status">{status}</span>
      <MicNote mic={l} onUse={(asIs) => void hand(l.reuse(asIs))}>{kept && <Button size="small" colour="plain" onClick={() => void l.start()}>Start again</Button>}</MicNote>
      {(busy || l.live) && <p className={s.live} aria-live="off">{l.live || <span className="muted">{l.mode === "record" ? "Your words appear after you stop." : "Your words appear here."}</span>}</p>}
      {!voiceOnly && (l.state === "idle" || l.asking) && <Button colour="plain" size="small" icon="pen" onClick={() => { if (l.asking) l.cancel(); if (l.live) setDraft((d) => d || l.live); setTyping(true); }}>Type instead</Button>}
    </div>
  );
}
