"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Bar, Button, Icon, Notice } from "@/components/ui";
import { Animal } from "@/components/art/Animal";
import type { SoundLesson } from "@/content/schema";
import { makersFrom } from "@/engine/makers";
import { sample } from "@/engine/random";
import type { ExerciseOf } from "@/engine/types";
import { playSound } from "@/lib/sfx";
import { speak, stopSpeaking } from "@/lib/speech/tts";
import { useStore } from "@/store/store";
import s from "./trainer.module.css";

type Item = ExerciseOf<"listen">;
const LENGTH = 8;

/** Hear one word of a pair, pick which. Every answer is saved for the stuck radar and later review. */
export function EarQuiz({ lesson, onSay }: { lesson: SoundLesson; onSay: () => void }) {
  const save = useStore((st) => st.answer);
  const makers = useMemo(() => makersFrom({ sounds: [lesson] }).filter((m) => m.kind === "listen"), [lesson]);
  const [items, setItems] = useState<Item[]>([]), [at, setAt] = useState(-1), [picked, setPicked] = useState<string | null>(null), [misses, setMisses] = useState<Item[]>([]), [mute, setMute] = useState(false);
  const asked = useRef(0), combo = useRef(0);
  const item = items[at], done = at >= items.length && items.length > 0;

  const play = async (text: string) => { const r = await speak(text); if (r === "unavailable") setMute(true); };
  const begin = () => { setItems(sample(makers, LENGTH).map((m) => m.make(Math.random) as Item)); setMisses([]); setPicked(null); setMute(false); combo.current = 0; setAt(0); };
  useEffect(() => { if (!item) return; asked.current = Date.now(); const t = setTimeout(() => void play(item.say), 250); return () => { clearTimeout(t); stopSpeaking(); }; }, [item]);

  const pick = (word: string) => {
    if (!item || picked) return;
    const right = word === item.answer;
    setPicked(word);
    combo.current = right ? combo.current + 1 : 0;
    playSound(right ? "right" : "wrong");
    save(item, { score: right ? 1 : 0, ms: Date.now() - asked.current, given: word }, { game: "accent", combo: combo.current });
    if (!right) setMisses((m) => [...m, item]);
  };
  const go = () => { setPicked(null); setAt((n) => n + 1); };
  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  keys.current = (e) => {
    if (!item || (e.target as HTMLElement).closest("input, textarea, select") || e.metaKey || e.ctrlKey) return;
    if (!picked && (e.key === "1" || e.key === "2")) { e.preventDefault(); pick(item.options[Number(e.key) - 1]!); }
    else if (e.key.toLowerCase() === "r") void play(item.say);
  };
  useEffect(() => { const f = (e: KeyboardEvent) => keys.current(e); window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, []);

  if (mute) return <Notice colour="wattle">This device did not play a voice, so an ear quiz would not be fair. Check the volume, or add an English voice in your phone or computer settings. <Button size="small" colour="quiet" onClick={begin} style={{ marginTop: 10 }}>Try again</Button></Notice>;
  if (at < 0) return <div className={s.start}><Icon name="headphones" size={54} /><p>You hear one word. Pick which of the two it was. {Math.min(LENGTH, makers.length)} questions, about a minute.</p><Button colour="reef" size="big" onClick={begin}>Start the ear quiz</Button></div>;
  if (done) {
    const right = items.length - misses.length;
    return (
      <div className={s.end} aria-live="polite">
        <Animal name="lyrebird" mood={right === items.length ? "wow" : right / items.length >= 0.7 ? "happy" : "thinking"} size={104} />
        <h3>{right} of {items.length} heard right</h3>
        <p className="muted">{right === items.length ? "Your ear is ready. Now let your mouth copy it." : right / items.length >= 0.7 ? "Good ears. Play the ones you mixed up, slowly." : "This pair is hard for your ear today. Listen to both words a few times, then try again."}</p>
        {misses.length > 0 && <ul className={s.misses}>{misses.map((m) => <li key={m.id}>{m.options.map((o) => <button key={o} type="button" className={s.mini} onClick={() => void speak(o)}><Icon name="volume" size={18} />{o}</button>)}</li>)}</ul>}
        <div className="row-wrap" style={{ justifyContent: "center", gap: 14 }}><Button icon="refresh" onClick={begin}>Play again</Button><Button colour="quiet" icon="mic" onClick={onSay}>Now say them</Button></div>
      </div>
    );
  }
  return (
    <div className={s.quiz}>
      <div className="row"><div className="grow"><Bar value={at + (picked ? 1 : 0)} max={items.length} colour="reef" label="Quiz progress" /></div><span className="muted num small">{at + 1} of {items.length}</span></div>
      <button type="button" className={s.horn} onClick={() => void play(item!.say)} aria-label="Play the word again"><Icon name="volume" size={46} /></button>
      <div className={s.duel} role="group" aria-label="Which word did you hear?">
        {item!.options.map((o, i) => {
          const state = !picked ? "" : o === item!.answer ? s.right : o === picked ? s.wrong : s.dim;
          return <button key={o} type="button" className={`${s.choice} ${state}`} onClick={() => (picked ? void speak(o) : pick(o))} aria-label={picked ? `Hear ${o}` : o}>{o}{picked && (o === item!.answer || o === picked) ? <Icon name={o === item!.answer ? "check" : "x"} /> : <kbd className={s.key} aria-hidden="true">{i + 1}</kbd>}</button>;
        })}
      </div>
      <div className={s.after} aria-live="polite">
        {picked ? <><p><strong>{picked === item!.answer ? "Yes" : "Not this time"}.</strong> It was “{item!.answer}”. Tap both words to compare.</p><Button autoFocus onClick={go} iconEnd="arrow">{at + 1 === items.length ? "See the result" : "Next word"}</Button></> : <p className="muted">Which word did you hear? Tap the speaker to hear it again.</p>}
      </div>
    </div>
  );
}
