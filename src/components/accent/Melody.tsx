"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Animal } from "@/components/art/Animal";
import { Button, Field, Icon, Notice, Segmented } from "@/components/ui";
import { PROBLEM_TEXT } from "@/lib/speech/listen";
import { speak, stopSpeaking } from "@/lib/speech/tts";
import { useSettings } from "@/store/store";
import { MelodyChart } from "./MelodyChart";
import { readMelody, TONES, TONE_IDS, type Tone } from "./melody";
import { cleanTrack, endOf, groupMoves, voicedSeconds, type PitchFrame } from "./pitch";
import { useVoice } from "./useVoice";
import s from "./melody.module.css";

/** Record one line and see where the voice goes. A picture, not a mark: nothing is scored, saved or sent. */
export function Melody() {
  const { noMic } = useSettings(), v = useVoice(10);
  const [tone, setTone] = useState<Tone>("statement"), [n, setN] = useState(0), [own, setOwn] = useState<string | null>(null);
  const [before, setBefore] = useState<PitchFrame[] | null>(null), [cursor, setCursor] = useState<number | null>(null);
  const player = useRef<HTMLAudioElement | null>(null), raf = useRef(0);
  const info = TONES[tone], text = own?.trim() || info.lines[n % info.lines.length]!;
  const recording = v.state === "recording", track = useMemo(() => cleanTrack(v.frames), [v.frames]);
  const done = v.state === "idle" && v.frames.length > 0;
  const reading = useMemo(() => (done ? readMelody(tone, endOf(track), voicedSeconds(track), groupMoves(track)) : null), [done, tone, track]);

  const hush = () => { stopSpeaking(); cancelAnimationFrame(raf.current); player.current?.pause(); player.current = null; setCursor(null); };
  useEffect(() => () => { cancelAnimationFrame(raf.current); player.current?.pause(); }, []);
  const fresh = () => { hush(); v.clear(); setBefore(null); };
  const record = () => { hush(); if (done && reading?.fits !== null) setBefore(track); void v.start(); };
  const playMe = () => {
    if (!v.url) return;
    if (player.current) { hush(); return; }
    hush();
    const a = (player.current = new Audio(v.url));
    const tick = () => { setCursor(a.currentTime); raf.current = requestAnimationFrame(tick); };
    a.onended = a.onerror = () => { if (player.current === a) hush(); };
    a.play().then(tick, hush);
  };

  return (
    <div className="stack">
      <Segmented<Tone> label="Type of line" value={tone} onChange={(t) => { fresh(); setTone(t); setN(0); setOwn(null); }} options={TONE_IDS.map((t) => ({ value: t, label: TONES[t].label }))} />
      <section className={s.stage} aria-label="Record your line">
        <div className={s.line}>
          <p className={s.text}>{text}</p>
          <div className="row-wrap">
            <Button size="small" colour="reef" icon="volume" onClick={() => { hush(); void speak(text); }}>Listen</Button>
            <Button size="small" colour="quiet" icon="shuffle" disabled={recording} onClick={() => { fresh(); setOwn(null); setN(n + 1); }}>New line</Button>
            <Button size="small" colour="plain" icon="pen" disabled={recording} onClick={() => { fresh(); setOwn(own === null ? "" : null); }}>{own === null ? "My own" : "Examples"}</Button>
          </div>
          {own !== null && <Field label="Your line" value={own} maxLength={120} placeholder={info.lines[0]} onChange={(e) => setOwn(e.target.value)} />}
        </div>

        <div>
          <MelodyChart track={track} before={before} shape={info.shape} running={recording} seconds={v.seconds} cursor={cursor} label={reading ? `Your melody. ${reading.title}.` : `The shape to aim for. ${info.aim}`} />
          <div className={s.legend}><span><i className={s.keyMine} />You</span><span><i className={s.keyAim} />Aim for this</span>{before && !recording && <span><i className={s.keyGhost} />Your last try</span>}<span className={s.keyLoud}><i />How loud</span></div>
        </div>

        <div className={s.side}>
        <div aria-live="polite">
          {reading && <div className={s.reading}><Animal name="lyrebird" mood={reading.fits === null ? "thinking" : reading.fits ? "happy" : "calm"} size={68} /><div><p className={s.title}>{reading.title}</p><p>{reading.detail}{reading.fits === false && <> <Link href={`/accent/${info.lesson}`}>Read how to do it</Link></>}</p></div></div>}
        </div>
        {noMic ? <Notice>The microphone is off in your <Link href="/settings">settings</Link>. You can still listen and copy the blue shape with your voice.</Notice> : (
          <div className={s.controls}>
            <button type="button" className={`${s.rec} ${recording ? s.on : ""}`} style={{ "--level": v.level } as CSSProperties} disabled={v.state === "starting" || v.state === "saving"} aria-label={recording ? "Stop recording" : done ? "Record again" : "Record"} onClick={() => (recording ? v.stop() : record())}><Icon name={recording ? "stop" : "mic"} size={38} /></button>
            <p role="status" className={done ? s.quiet : undefined}>{recording ? "Recording. Say the line, then tap to stop." : v.state === "starting" ? "Opening the microphone." : v.state === "saving" ? "Drawing your line." : done ? "Tap to try again. Your last line stays behind the new one." : info.aim}</p>
            {done && v.url && <Button colour="quiet" icon={cursor === null ? "play" : "pause"} onClick={playMe}>{cursor === null ? "Hear yourself" : "Stop"}</Button>}
          </div>
        )}
        </div>
        {v.problem && <div className={s.full}><Notice colour="bottlebrush">{PROBLEM_TEXT[v.problem].replace(/,? or type your answer/, "")}</Notice></div>}
      </section>

      <p className="muted small">This is a picture of your voice, not a mark. It follows how high your voice is and can miss a quiet or rough voice. The recording stays on this device and is gone when you leave.</p>
    </div>
  );
}
