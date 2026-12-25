"use client";
/**
 * A small microphone bar for games that ask you to speak many short turns. It uses the same listener as
 * TalkBox, but takes one row, can stop by itself after the last word, and can always be skipped.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Spoken } from "@/components/talk/TalkBox";
import { Button, Icon, TextArea } from "@/components/ui";
import { useAi } from "@/lib/ai";
import { useListen, type Heard } from "@/lib/speech/listen";
import { MicNote } from "@/lib/speech/MicNote";
import { useSettings } from "@/store/store";
import m from "./memory.module.css";

export interface SayBarProps {
  onHeard: (spoken: Spoken) => void;
  onLive?: (text: string) => void;
  /** The last expected word was heard: stop after a short silence. */
  ended?: boolean;
  /** Buttons beside the microphone. */
  left?: ReactNode;
  right?: ReactNode;
  /** Go on without a check. */
  onSkip?: () => void;
  skipLabel?: string;
  /** Under the microphone, before you start. */
  label?: string;
  typeLabel?: string;
  /** Open with the keyboard, because the learner chose to type last time. */
  typeFirst?: boolean;
  onTyping?: (typing: boolean) => void;
}

export function SayBar({ onHeard, onLive, ended, left, right, onSkip, skipLabel = "I said it aloud", label = "Tap and speak", typeLabel = "Type the lines from memory", typeFirst = false, onTyping }: SayBarProps) {
  const ai = useAi(), { noMic } = useSettings(), l = useListen({ aiReady: ai.speech });
  const [typing, setTypingNow] = useState(typeFirst), [draft, setDraft] = useState("");
  const since = useRef(0), busyStop = useRef(false), heardRef = useRef(onHeard), liveRef = useRef(onLive);
  heardRef.current = onHeard; liveRef.current = onLive;
  const setTyping = (t: boolean) => { setTypingNow(t); onTyping?.(t); };
  const voice = !noMic && (l.mode !== "none" || ai.checking);

  const hand = async (result: Promise<Heard>) => {
    if (busyStop.current) return;
    busyStop.current = true;
    const h = await result;
    busyStop.current = false;
    if (h.text.trim()) heardRef.current({ ...h, typed: false });
  };
  const finish = () => hand(l.stop());
  useEffect(() => { if (l.state === "listening") liveRef.current?.(l.live); }, [l.live, l.state]);
  useEffect(() => {
    if (!ended || l.state !== "listening") return;
    const t = setTimeout(() => void finish(), 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ended, l.live, l.state]);

  if (typing) return (
    <form className={m.typeForm} onSubmit={(e) => { e.preventDefault(); if (draft.trim()) onHeard({ text: draft.trim(), seconds: Math.max(5, (Date.now() - (since.current || Date.now())) / 1000), typed: true }); }}>
      <TextArea label={typeLabel} value={draft} autoFocus autoCapitalize="sentences" onChange={(e) => { since.current ||= Date.now(); setDraft(e.target.value); onLive?.(e.target.value); }} />
      <div className="row-wrap"><Button type="submit" disabled={!draft.trim()}>Check it</Button>{voice && <Button colour="plain" icon="mic" onClick={() => setTyping(false)}>Use the microphone</Button>}{onSkip && <Button colour="plain" onClick={onSkip}>{skipLabel}</Button>}{right}</div>
    </form>
  );
  const on = l.state === "listening", kept = l.state === "idle" ? l.kept : null;
  const tap = () => { if (on) { if (!l.tooSoon()) void finish(); } else void (kept ? l.resume() : l.start()); };
  const status = !voice ? "Say the lines aloud, then tap." : on ? (l.refused ? "I am listening. Finish first, then play the voice." : "Listening. Tap when you finish.")
    : l.state === "thinking" ? "Turning your voice into text…" : l.state === "starting" ? (l.asking ? "Your browser is asking about the microphone. Choose Allow." : "Opening the microphone…") : kept ? "Tap the mic to keep going." : label;
  return (
    <div className={m.bar}>
      <MicNote mic={l} onUse={(asIs) => void hand(l.reuse(asIs))}>{kept && <Button size="small" colour="plain" onClick={() => { liveRef.current?.(""); void l.start(); }}>Start again</Button>}</MicNote>
      <div className={m.barRow}>
        <div className={m.barSide} inert={on || l.state === "starting"} style={on || l.state === "starting" ? { opacity: 0.4 } : undefined}>{left}</div>
        {voice
          ? <button type="button" className={`${m.mic} ${on ? m.micOn : ""}`} style={{ "--level": l.level } as CSSProperties} disabled={l.state === "thinking" || l.state === "starting"} aria-label={on ? "Stop and check" : "Start speaking"} onClick={tap}><Icon name={on ? "stop" : "mic"} size={38} /></button>
          : onSkip && <Button size="big" onClick={onSkip}>{skipLabel}</Button>}
        <div className={m.barSide}>{right}</div>
      </div>
      <p className="muted" role="status">{status}</p>
      {!on && l.state !== "thinking" && <div className={m.barLinks}><Button colour="plain" size="small" icon="pen" onClick={() => { if (l.live) setDraft((d) => d || l.live); if (l.state === "starting") l.cancel(); setTyping(true); }}>Type it</Button>{voice && onSkip && <Button colour="plain" size="small" onClick={onSkip}>Skip the mic</Button>}</div>}
      {on && l.mode === "record" && <p className="muted small">Your words appear after you stop.</p>}
    </div>
  );
}
