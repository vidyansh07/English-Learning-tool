"use client";
/** One question: Roo reads it, you think, you answer once. */
import { useEffect, useRef, useState } from "react";
import { Animal } from "@/components/art/Animal";
import { clock, TalkBox, type Spoken } from "@/components/talk/TalkBox";
import { Bubble, Button, TextArea, tone } from "@/components/ui";
import type { ExamTask } from "@/content/schema";
import { wordCount } from "@/engine/text";
import { playSound } from "@/lib/sfx";
import { speak, stopSpeaking } from "@/lib/speech/tts";
import { useSettings } from "@/store/store";
import { useCountdown } from "./useCountdown";
import { WRITE_FACTOR, type Part } from "./plan";
import { bringIntoView } from "@/components/games/client/scroll";
import s from "./exam.module.css";


type Step = "listen" | "think" | "answer";

export function Question({ task, part, label, written, onAnswer }: { task: ExamTask; part: Part; label: string; written: boolean; onAnswer: (spoken: Spoken | null) => void }) {
  const { noAudio, timers } = useSettings();
  const [step, setStep] = useState<Step>("listen"), [typing, setTyping] = useState(written);
  // With no voice, reading takes thinking time, so we add it back.
  const [extra, setExtra] = useState(0);

  useEffect(() => {
    let on = true;
    const reading = Math.ceil(wordCount(task.prompt) / 3);
    if (noAudio) { setExtra(reading); setStep("think"); return; }
    void speak(task.prompt).then((r) => { if (!on || r === "stopped") return; if (r === "unavailable") setExtra(reading); setStep((x) => (x === "listen" ? "think" : x)); });
    return () => { on = false; stopSpeaking(); };
  }, [task, noAudio]);

  const start = () => { stopSpeaking(); setStep("answer"); };
  const total = task.prepSeconds + extra;
  const left = useCountdown(total, step === "think" && timers, start), whole = Math.ceil(left);
  useEffect(() => { if (step === "think" && timers && whole > 0 && whole <= 3) playSound("tick"); }, [whole, step, timers]);
  // The question moves under the finger, so bring the answer box into view.
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (step === "answer") bringIntoView(box.current, "nearest"); }, [step]);

  return (
    <div className={s.question} style={tone(part.colour)}>
      <p className={s.where}><strong>{part.title}</strong><span>{label}</span></p>
      <div className={s.asks}><Animal name="kangaroo" mood={step === "answer" ? "thinking" : "calm"} size={72} /><Bubble className="grow"><h2 className={s.prompt}>{task.prompt}</h2></Bubble></div>
      {step === "answer" ? (
        <div ref={box} className={s.answer}>
          {typing ? <Written seconds={timers ? task.talkSeconds * WRITE_FACTOR : undefined} onSend={onAnswer} /> : <>
            <TalkBox autoStart voiceOnly maxSeconds={timers ? task.talkSeconds : undefined} onDone={onAnswer} startLabel="Tap and speak" />
            <div className="row-wrap" style={{ justifyContent: "center" }}><Button colour="plain" size="small" icon="pen" onClick={() => setTyping(true)}>Write this answer</Button><Button colour="plain" size="small" onClick={() => onAnswer(null)}>Skip this question</Button></div>
          </>}
        </div>
      ) : (
        <div className={s.think}>
          {step === "think" && timers ? <Ring left={left} total={total} /> : <p className={s.listening}>{step === "listen" ? "Listen to the question" : "Take the time you need"}</p>}
          <p className="muted" role="status">{step === "listen" ? "Your thinking time starts when Roo stops." : typing ? "Plan your answer. Then the page opens for you to write." : timers ? "Plan your first sentence. The microphone opens by itself." : "Plan your first sentence, then start."}</p>
          <Button size="big" wide colour={step === "think" ? "gum" : "quiet"} icon={typing ? "pen" : "mic"} onClick={start}>{typing ? "Write my answer now" : "Answer now"}</Button>
        </div>
      )}
    </div>
  );
}

function Ring({ left, total }: { left: number; total: number }) {
  const r = 60, len = 2 * Math.PI * r;
  return (
    <div className={s.ring} role="timer" aria-label={`${Math.ceil(left)} seconds to think`}>
      <svg viewBox="0 0 140 140" aria-hidden="true"><circle cx="70" cy="70" r={r} fill="none" stroke="var(--bg-2)" strokeWidth="14" /><circle cx="70" cy="70" r={r} fill="none" stroke="var(--fill)" strokeWidth="14" strokeLinecap="round" strokeDasharray={`${(len * left) / total} ${len}`} transform="rotate(-90 70 70)" /></svg>
      <span aria-hidden="true"><strong>{Math.ceil(left)}</strong>to think</span>
    </div>
  );
}

function Written({ seconds, onSend }: { seconds?: number; onSend: (spoken: Spoken | null) => void }) {
  const [text, setText] = useState(""), started = useRef(Date.now()), sent = useRef(false);
  const send = () => { if (sent.current) return; sent.current = true; const t = text.trim(); onSend(t ? { text: t, seconds: Math.max(5, (Date.now() - started.current) / 1000), typed: true } : null); };
  const left = useCountdown(seconds ?? 0, Boolean(seconds), send);
  return (
    <form className="stack" style={{ width: "100%" }} onSubmit={(e) => { e.preventDefault(); send(); }}>
      <TextArea label="Your answer (written version)" rows={6} autoFocus value={text} onChange={(e) => setText(e.target.value)} hint="Write the way you would speak. There is no fluency score for a written answer." />
      <div className="between"><span className="muted num" role="timer">{seconds ? `${clock(Math.ceil(left))} left` : "No time limit"}</span><span className="muted small num">{wordCount(text)} words</span></div>
      <Button type="submit" size="big" wide>{text.trim() ? "Send my answer" : "Skip this question"}</Button>
    </form>
  );
}
