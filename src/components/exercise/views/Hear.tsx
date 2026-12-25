"use client";
/** listen and stress: train the ear. */
import { useEffect, useRef, useState } from "react";
import { Button, Icon, SayButton } from "@/components/ui";
import { speak, stopSpeaking } from "@/lib/speech/tts";
import { useSettings } from "@/store/store";
import { Key, PlayBig, cx, useKeys, useNumberKeys, useVoice, type ViewProps } from "../parts";
import { NoVoice } from "./Write";
import s from "../exercise.module.css";

export function ListenView({ ex, commit, skip, locked }: ViewProps<"listen">) {
  const [picked, setPicked] = useState<string | null>(null);
  const voice = useVoice(ex.say, true);
  const pick = (o: string) => { if (locked) return; setPicked(o); commit(o === ex.answer ? 1 : 0, o); };
  useNumberKeys(ex.options.length, (i) => pick(ex.options[i]!), !locked);
  useKeys((e) => { if (e.key === " " && document.activeElement?.tagName !== "BUTTON") { e.preventDefault(); voice.play(); } }, !locked);
  if (voice.state === "none" && !locked) return <NoVoice onSkip={skip} onRetry={() => voice.play()}><p className={s.heroWord} style={{ fontSize: "1.9rem" }}>{ex.options.join(" / ")}</p></NoVoice>;
  return (
    <>
      <div className={s.mid}><div className={s.player}>
        <PlayBig state={voice.state} onPlay={voice.play} />
        <Button colour="quiet" size="small" icon="turtle" onClick={() => voice.play(true)}>Play slowly</Button>
        {voice.state === "blocked" && <p className="muted" role="status">Tap the speaker to start.</p>}
      </div></div>
      <div className={s.low}>
        <div className={cx(s.keys, s.two)}>{ex.options.map((o, i) => <Key key={o} n={i + 1} state={!locked ? (o === picked ? "picked" : "idle") : o === ex.answer ? "right" : o === picked ? "wrong" : "dim"} disabled={locked} onClick={() => pick(o)}>{o}</Key>)}</div>
        {locked ? <div className={s.quietRow} style={{ alignItems: "center" }}><span className="muted">Compare them:</span>{ex.options.map((o) => <span key={o} className="row" style={{ gap: 0, marginLeft: 10 }}><strong>{o}</strong><SayButton text={o} label="Hear" /></span>)}</div>
          : <div className={s.quietRow}><Button colour="plain" size="small" onClick={skip}>I can&apos;t listen now</Button></div>}
      </div>
    </>
  );
}

export function StressView({ ex, commit, locked }: ViewProps<"stress">) {
  const { noAudio } = useSettings();
  const [picked, setPicked] = useState<number | null>(null), mine = useRef(false);
  useEffect(() => stopSpeaking, []);
  const tap = (i: number) => { if (locked) return; mine.current = true; setPicked(i); commit(i === ex.stress ? 1 : 0, ex.syllables[i]); };
  useNumberKeys(ex.syllables.length, tap, !locked);
  // Hear the beat right after the answer: first the word, then the whole sentence.
  useEffect(() => {
    if (!locked || !mine.current || noAudio) return;
    let on = true;
    // Let the right / wrong sound finish first.
    const t = setTimeout(() => void speak(ex.word, { rate: 0.8 }).then((r) => { if (on && r === "done") void speak(ex.sentence); }), 380);
    return () => { on = false; clearTimeout(t); };
  }, [locked, noAudio, ex.word, ex.sentence]);
  const at = ex.sentence.toLowerCase().indexOf(ex.word.toLowerCase());
  return (
    <>
      <div className={s.mid}>
        <div className={s.hero}><p className={cx(s.heroWord, ex.word.length > 11 && s.heroMid)}>{ex.word}</p></div>
        <div className={s.beats}>{ex.syllables.map((x, i) => { const strong = i === ex.stress; return <button key={i} type="button" className={cx(s.beat, locked && (strong ? s.beatStrong : i === picked ? s.beatWrong : s.beatSoft))} disabled={locked} onClick={() => tap(i)}>{x}{locked && (strong || i === picked) && <span className={s.beatNote}>{strong ? "strong" : "soft"}</span>}</button>; })}</div>
        {locked && <div className={s.paper}><div className="row"><p className="grow" style={{ fontSize: "1.12rem" }}>{at >= 0 ? <>{ex.sentence.slice(0, at)}<strong>{ex.sentence.slice(at, at + ex.word.length)}</strong>{ex.sentence.slice(at + ex.word.length)}</> : ex.sentence}</p><SayButton text={ex.sentence} slow /></div></div>}
      </div>
      {!locked && <p className="center muted small"><Icon name="wave" size={18} style={{ display: "inline", verticalAlign: "-3px" }} /> Say it softly to yourself first. One part is longer and louder.</p>}
    </>
  );
}
