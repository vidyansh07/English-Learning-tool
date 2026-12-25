"use client";
/** type and dictation: produce it with your own fingers. */
import { useEffect, useRef, useState } from "react";
import { Button, Icon, Notice } from "@/components/ui";
import { matchSpeech, typedMatch } from "@/engine/text";
import { Gap, Legend, MarkedText, PlayBig, useVoice, cx, type ViewProps } from "../parts";
import s from "../exercise.module.css";

/** The hint "s · · ·   r · ·" as tiles that fill while you type. */
function Tiles({ hint, typed }: { hint: string; typed: string }) {
  const words = hint.split(/\s{3,}/).map((w) => w.split(" ").filter(Boolean)), given = typed.trimStart().split(/\s+/);
  const says = words.map((w) => `${w.length} letters, starts with ${w[0]}`).join("; then ");
  return <div className={s.tiles} role="img" aria-label={`Hint: ${says}`}>{words.map((w, i) => <span key={i} className={s.tileWord}>{w.map((ch, k) => { const mine = given[i]?.[k]; return <span key={k} className={cx(s.tile, mine && s.tileOn)}>{mine ?? (k === 0 ? ch : "")}</span>; })}</span>)}</div>;
}

export function TypeView({ ex, commit, locked }: ViewProps<"type">) {
  const [text, setText] = useState(""), field = useRef<HTMLInputElement>(null);
  useEffect(() => { field.current?.focus({ preventScroll: true }); }, []);
  const check = () => { if (!text.trim()) return; const m = typedMatch(text, ex.answers); commit(m === "exact" ? 1 : m === "typo" ? 0.9 : 0, text.trim()); };
  const right = typedMatch(text, ex.answers) !== "no", [before, after = ""] = ex.question.split(/_{3,}/);
  return (
    <form style={{ display: "contents" }} onSubmit={(e) => { e.preventDefault(); check(); }}>
      <div className={s.mid}><div className={s.paper}><p className={cx(s.sentence, ex.question.length > 90 && s.sentenceLong)}>{before}<Gap value={text.trim() || null} answer={ex.answers[0]!} locked={locked} right={right} active />{after}</p></div></div>
      {!locked && (
        <div className={s.low}>
          <Tiles hint={ex.hint} typed={text} />
          <div className={s.dock}>
            <input ref={field} className={s.typed} value={text} onChange={(e) => setText(e.target.value)} aria-label="The missing word" placeholder="Type it here" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="done" maxLength={60} />
            <Button type="submit" size="big" wide disabled={!text.trim()}>Check</Button>
            <div className={s.quietRow}><Button colour="plain" size="small" onClick={() => commit(0)}>I don&apos;t know this one</Button></div>
          </div>
        </div>
      )}
    </form>
  );
}

export function DictationView({ ex, commit, skip, locked }: ViewProps<"dictation">) {
  const [text, setText] = useState(""), field = useRef<HTMLTextAreaElement>(null);
  const voice = useVoice(ex.say, true);
  // On a phone the keyboard would cover the speaker, so there the learner opens it when ready.
  useEffect(() => { if (!matchMedia("(pointer: coarse)").matches) field.current?.focus({ preventScroll: true }); }, []);
  const check = () => { if (text.trim()) commit(matchSpeech(ex.say, text).score, text.trim()); };
  if (locked) {
    const m = matchSpeech(ex.say, text);
    return (
      <div className={s.mid}><div className={s.paper}>
        <MarkedText text={ex.say} marks={m.marks} />
        {m.score < 1 && <><Legend marks={m.marks} close="nearly right" missing="missing or different" /><p className={s.heard}>You typed: {text.trim() || "nothing"}</p></>}
      </div></div>
    );
  }
  if (voice.state === "none") return <NoVoice onSkip={skip} onRetry={() => voice.play()}><p className={s.sentence}>{ex.say}</p></NoVoice>;
  return (
    <form style={{ display: "contents" }} onSubmit={(e) => { e.preventDefault(); check(); }}>
      <div className={s.mid}><div className={s.player}><PlayBig state={voice.state} onPlay={voice.play} /><Button colour="quiet" size="small" icon="turtle" onClick={() => voice.play(true)}>Play slowly</Button>{voice.state === "blocked" && <p className="muted" role="status">Tap the speaker to start.</p>}</div></div>
      <div className={s.low}><div className={s.dock}>
        <textarea ref={field} className={s.typed} rows={2} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); check(); } }} aria-label="Type what you hear" placeholder="Type what you hear" autoCorrect="off" spellCheck={false} enterKeyHint="done" maxLength={300} />
        <Button type="submit" size="big" wide disabled={!text.trim()}>Check</Button>
        <div className={s.quietRow}><Button colour="plain" size="small" onClick={skip}>I can&apos;t listen now</Button></div>
      </div></div>
    </form>
  );
}

/** This device cannot speak: show the words and let the learner go on without losing anything. */
export function NoVoice({ children, onSkip, onRetry }: { children: React.ReactNode; onSkip: () => void; onRetry: () => void }) {
  return (
    <>
      <div className={s.mid}><div className={cx(s.paper, "stack")}>{children}<Notice colour="reef" icon="volume">This device has no English voice right now, so I cannot play it. Read it aloud instead. Skipping costs nothing.</Notice></div></div>
      <div className={s.dock}><Button size="big" wide onClick={onSkip}>Skip sound questions</Button><div className={s.quietRow}><Button colour="plain" size="small" onClick={onRetry}><Icon name="refresh" size={18} />Try the sound again</Button></div></div>
    </>
  );
}
