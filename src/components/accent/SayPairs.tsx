"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Bar, Button, Icon, Notice } from "@/components/ui";
import { Animal } from "@/components/art/Animal";
import type { SoundLesson } from "@/content/schema";
import { sample } from "@/engine/random";
import { useAi } from "@/lib/ai";
import { playSound } from "@/lib/sfx";
import { useListen, type Heard } from "@/lib/speech/listen";
import { MicNote } from "@/lib/speech/MicNote";
import { speak } from "@/lib/speech/tts";
import { useStore } from "@/store/store";
import { heardWhich } from "./sounds";
import s from "./trainer.module.css";

type Outcome = "hit" | "other" | "unsure";
interface Turn { say: string; not: string }
const LENGTH = 5;

/** Say one word of a pair; the browser tells which word it heard. Saved once, at the end of the round. */
export function SayPairs({ lesson }: { lesson: SoundLesson }) {
  const ai = useAi(), l = useListen({ aiReady: ai.speech, record: false }), finish = useStore((st) => st.finishGame);
  const [turns, setTurns] = useState<Turn[]>([]), [at, setAt] = useState(-1), [out, setOut] = useState<{ what: Outcome; heard: string } | null>(null), [results, setResults] = useState<Outcome[]>([]);
  const t0 = useRef(0), busy = useRef(false);
  const turn = turns[at], done = turns.length > 0 && at >= turns.length;

  const begin = () => { t0.current = Date.now(); setTurns(sample(lesson.pairs, LENGTH).map((p) => (Math.random() < 0.5 ? { say: p.a, not: p.b } : { say: p.b, not: p.a }))); setResults([]); setOut(null); setAt(0); };
  const hand = async (result: Promise<Heard>) => {
    if (busy.current || !turn) return;
    busy.current = true;
    const h = await result;
    busy.current = false;
    if (!h.text) return;
    const which = heardWhich(h.text, turn.say, turn.not), what: Outcome = which === "a" ? "hit" : which === "b" ? "other" : "unsure";
    playSound(what === "hit" ? "right" : "tap");
    setOut({ what, heard: h.text });
    setResults((r) => { const c = [...r]; if (c[at] !== "hit") c[at] = what; return c; }); // a second try can only help
  };
  const check = () => hand(l.stop());
  // One word is enough: stop shortly after the text stops changing.
  useEffect(() => {
    if (l.state !== "listening") return;
    if (l.seconds > 7) { void check(); return; }
    if (l.live) { const t = setTimeout(() => void check(), 900); return () => clearTimeout(t); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [l.live, l.state, l.seconds > 7]);

  // The word was heard before the microphone failed: that is all this game needs.
  useEffect(() => { if (l.kept === "words") void hand(l.reuse()); }, [l.kept]); // eslint-disable-line react-hooks/exhaustive-deps

  const next = () => {
    setOut(null);
    if (at + 1 < turns.length) { setAt(at + 1); return; }
    // An unclear word is half a point: single words are hard for any speech-to-text.
    const score = turns.reduce((n, _, i) => n + (results[i] === "hit" ? 1 : results[i] === "unsure" ? 0.5 : 0), 0) / turns.length;
    finish({ game: "accent", skill: "accent", level: lesson.level, score, ms: Date.now() - t0.current, xp: 6 + 5 * results.filter((r) => r === "hit").length, tag: lesson.id, tagLabel: lesson.title });
    setAt(at + 1);
  };

  if (l.mode === "none") return ai.checking ? null : <Notice colour="wattle">This browser cannot turn speech into text, so it cannot tell your two words apart. Use Chrome, Edge or Safari, or say the pairs aloud after the voice in “Hear them”.</Notice>;
  if (at < 0) return <div className={s.start}><Icon name="mic" size={54} /><p>Say one word of a pair. The browser writes down which one it heard.</p><p className="muted small">It guesses, so one wrong guess means little. The same wrong guess three times is a real clue.</p><Button size="big" onClick={begin}>Start speaking</Button></div>;
  if (done) {
    const hits = results.filter((r) => r === "hit").length;
    return (
      <div className={s.end} aria-live="polite">
        <Animal name="lyrebird" mood={hits >= 4 ? "wow" : hits >= 2 ? "happy" : "thinking"} size={104} />
        <h3>{hits} of {turns.length} words came through</h3>
        <p className="muted">{hits >= 4 ? "The browser could tell your words apart. That is a good sign." : "Go back to the mouth steps, say each word slowly, and make the difference bigger than feels normal."}</p>
        <ul className={s.outcomes}>{turns.map((t, i) => <li key={`${t.say}${i}`}><Icon name={results[i] === "hit" ? "check" : results[i] === "other" ? "x" : "wave"} style={{ color: results[i] === "hit" ? "var(--gum)" : results[i] === "other" ? "var(--bottlebrush)" : "var(--ink-2)" }} /><strong>{t.say}</strong><span className="muted">{results[i] === "hit" ? "heard right" : results[i] === "other" ? `heard as ${t.not}` : results[i] === "unsure" ? "not clear" : "skipped"}</span></li>)}</ul>
        <Button icon="refresh" onClick={begin}>Go again</Button>
      </div>
    );
  }
  const listening = l.state === "listening", still = listening || l.state === "starting"; // the voice waits while the microphone is on
  return (
    <div className={s.quiz}>
      <div className="row"><div className="grow"><Bar value={at + (out ? 1 : 0)} max={turns.length} label="Round progress" /></div><span className="muted num small">{at + 1} of {turns.length}</span></div>
      <div className={s.target}><button type="button" className={s.sayWord} disabled={still} style={still ? { color: "inherit", opacity: 1 } : undefined} onClick={() => void speak(turn!.say)} aria-label={`Hear ${turn!.say}`}>{turn!.say}<Icon name="volume" size={26} style={still ? { opacity: 0.25 } : undefined} /></button><span className="muted">not “{turn!.not}”</span></div>
      <button type="button" className={`${s.talk} ${listening ? s.on : ""}`} style={{ "--level": l.level } as CSSProperties} disabled={l.state === "starting" || l.state === "thinking"} aria-label={listening ? "Stop and check" : `Say ${turn!.say}`} onClick={() => { if (!listening) { setOut(null); void l.start(); } else if (!l.tooSoon()) void check(); }}><Icon name={listening ? "stop" : "mic"} size={40} /></button>
      <div className={s.after} aria-live="polite">
        {listening ? <p className="muted">Listening. Say “{turn!.say}” once.</p> : l.state === "thinking" ? <p className="muted">Checking what it heard.</p> : l.state === "starting" ? <p className="muted">{l.asking ? "Your browser is asking about the microphone. Choose Allow." : "Opening the microphone."}</p>
          : out ? <>
            <p>{out.what === "hit" ? <><strong>The browser heard “{turn!.say}”.</strong> That is the word you wanted.</> : out.what === "other" ? <><strong>The browser heard “{turn!.not}”.</strong> {lesson.mouth[0]}</> : <><strong>The browser wrote “{out.heard}”.</strong> That is neither word. Say it a little slower and closer to the microphone.</>}</p>
            <div className="row-wrap">{out.what !== "hit" && <Button colour="quiet" icon="refresh" onClick={() => { setOut(null); void l.start(); }}>Try again</Button>}<Button autoFocus={out.what === "hit"} iconEnd="arrow" onClick={next}>{at + 1 === turns.length ? "See the result" : "Next word"}</Button></div>
          </> : l.problem ? <><MicNote mic={l} onUse={(asIs) => void hand(l.reuse(asIs))} /><Button colour="plain" onClick={next}>Skip this word</Button></> : <p className="muted">Tap the microphone and say the word once.</p>}
      </div>
    </div>
  );
}
