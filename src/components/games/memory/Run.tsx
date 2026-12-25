"use client";
/** Five rounds over one script. Long scripts go a few lines at a time; the last round is always the whole thing. */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Spoken } from "@/components/talk/TalkBox";
import { Button, Icon, Notice } from "@/components/ui";
import { wordCount } from "@/engine/text";
import { playSound } from "@/lib/sfx";
import { useSettings } from "@/store/store";
import { Lines, sayText, wordAt } from "./Lines";
import m from "./memory.module.css";
import { Pins } from "./Pins";
import { SayBar } from "./SayBar";
import { checkWords, follow, LAST_ROUND, lookOf, ROUNDS, smallGaps, type Check, type Script, type Word } from "./script";
import { SmallWords } from "./SmallWords";
import { useSay } from "./useSay";

export interface RunEnd { spoken: Spoken; check: Check; looked: boolean }
export interface RunProps { script: Script; /** The plan of the script: the only help in the last round. */ steps: string[]; startRound?: number; /** One part of a round is done. */ onTurn: () => void; onEnd: (r: RunEnd) => void; /** The learner said it without the app listening. */ onSelfCheck: () => void }

export function Run({ script, steps, startRound = 1, onTurn, onEnd, onSelfCheck }: RunProps) {
  const { noAudio } = useSettings(), say = useSay();
  const [round, setRound] = useState(startRound), [part, setPart] = useState(0), [stop, setStop] = useState(false);
  const [live, setLive] = useState(""), [check, setCheck] = useState<Check | null>(null), [open, setOpen] = useState<Set<number>>(new Set()), [showAll, setShowAll] = useState(false);
  const [typed, setTyped] = useState(false), [tooShort, setTooShort] = useState(false);
  const looked = useRef(false), after = useRef<HTMLDivElement>(null), top = useRef<HTMLHeadingElement>(null);
  const last = round === LAST_ROUND, words = last ? script.words : script.chunks[part]!, info = ROUNDS[round - 1]!, parts = last ? 1 : script.chunks.length;
  const heard = useMemo(() => follow(words, live), [words, live]);
  const look = useCallback((w: Word) => (showAll ? "show" : lookOf(script, w, round)), [script, round, showAll]);
  const peek = useCallback((i: number) => setOpen((o) => new Set(o).add(i)), []);

  const clear = () => { say.stop(); setLive(""); setCheck(null); setOpen(new Set()); setShowAll(false); setTooShort(false); };
  const go = (r: number, p: number) => { clear(); setRound(r); setPart(p); if (r !== round) playSound("tap"); };
  const next = () => {
    onTurn();
    if (part + 1 < parts) return go(round, part + 1);
    if (round === 3 && smallGaps(script).length) { clear(); return setStop(true); }
    go(round + 1, 0);
  };
  const onHeard = (spoken: Spoken) => {
    say.stop();
    const c = checkWords(words, spoken.text);
    if (last && wordCount(spoken.text) < 5 && c.total > 9) { setLive(""); return setTooShort(true); }
    if (last) return onEnd({ spoken, check: c, looked: looked.current });
    playSound(c.score >= 0.8 ? "right" : "tap");
    setCheck(c);
  };
  // Keyboard and screen reader users land on the next useful thing.
  useEffect(() => { if (check) after.current?.querySelector("button")?.focus({ preventScroll: true }); }, [check]);
  const place = `${round}-${part}-${stop}`, before = useRef(place);
  useEffect(() => { if (before.current === place) return; before.current = place; window.scrollTo({ top: 0 }); top.current?.focus({ preventScroll: true }); }, [place]);

  const pins = <Pins labels={ROUNDS.map((r) => r.short)} at={stop ? 3 : round - 1} />;
  if (stop) return <>{pins}<header className={m.head}><h2 ref={top} tabIndex={-1}>Small words stop</h2><p className="muted">Put a, an and the back where they belong.</p></header><SmallWords script={script} onDone={() => { onTurn(); setStop(false); go(4, 0); }} /></>;

  const nextName = part + 1 < parts ? "Next lines" : round === LAST_ROUND - 1 ? "Last round: from memory" : "Next round";
  const weak = check && check.score < 0.6;
  const again = typed ? "Type it again" : "Say it again";
  const missedSmall = check?.small.missed ?? [];
  return (
    <>
      {pins}
      <header className={m.head}><h2 ref={top} tabIndex={-1}>{info.title}</h2><p className="muted">{info.line}</p></header>
      <div className={m.speech} key={place}>
        {parts > 1 && <div className={m.partRow}><span className="num">Part {part + 1} of {parts}</span><span className={m.partDots} aria-hidden="true">{script.chunks.map((_, i) => <i key={i} data-on={i <= part || undefined} />)}</span></div>}
        {last && !showAll && <ol className={m.plan} aria-label="The plan of your script">{steps.map((s, i) => <li key={s}><span className="num">{i + 1}</span>{s}</li>)}</ol>}
        <div className={last && !showAll ? m.wall : undefined}>
          <Lines words={words} look={look} lit={check ? undefined : heard.lit} marks={check?.marks} open={open} onOpen={last || check || (round === 4) ? undefined : peek} now={say.at >= 0 ? wordAt(words, say.char) : undefined} teach={round === 1 && !check} />
        </div>
      </div>
      <div className={m.dock}>
        {round === 1 && !check && !live && <p className={m.key}><span className={m.power}>Purple</span> words sound strong. <span className={m.small}>Underlined</span> words are small, but clients notice them.</p>}
        {say.failed && <Notice>This device could not play the voice. Read the lines aloud yourself.</Notice>}
        {tooShort && <Notice>That was only a few words. Say as much as you can, or tap "Show me" for help.</Notice>}
        {check ? (
          <div className={m.after} aria-live="polite">
            <p className={m.count}><strong className="num">{check.hit} of {check.total}</strong> words {typed ? "match" : "came through"}{check.score >= 0.9 ? (typed ? ". Well remembered." : ". That was clear.") : check.score >= 0.6 ? "." : typed ? ". Look at the red words, then try again." : ". Say it again, a little slower."}</p>
            {missedSmall.length > 0 && <p className={m.smallNote}><Icon name="info" size={20} /><span>{typed ? "Missing" : "Not heard"}: {missedSmall.slice(0, 3).map((x, i) => <span key={i}>{i > 0 && ", "}<strong>{x}</strong></span>)}. {typed ? "Small words, but clients notice them." : "Phones often drop these small words, so say them clearly."}</span></p>}
            <div className={m.afterButtons} ref={after}>
              <Button size="big" wide onClick={weak ? () => { setCheck(null); setLive(""); } : next}>{weak ? again : nextName}</Button>
              <Button colour="plain" onClick={weak ? next : () => { setCheck(null); setLive(""); }}>{weak ? nextName : again}</Button>
            </div>
          </div>
        ) : (
          <SayBar key={place} typeFirst={typed} onTyping={setTyped} onHeard={onHeard} onLive={setLive} ended={heard.ended} label={last ? "Tap, look up and speak" : "Tap and say these lines"}
            onSkip={last ? () => { say.stop(); onSelfCheck(); } : next}
            left={!last && !noAudio ? <button type="button" className={m.side} onClick={() => (say.at >= 0 ? say.stop() : void say.play([sayText(words)]))}><Icon name={say.at >= 0 ? "stop" : "volume"} size={26} />{say.at >= 0 ? "Stop" : "Listen"}</button> : undefined}
            right={round > 1 ? <button type="button" className={m.side} aria-pressed={showAll} onClick={() => { if (last) looked.current = true; setShowAll(!showAll); }}><Icon name="bulb" size={26} />{showAll ? "Hide" : "Show me"}</button> : undefined} />
        )}
      </div>
    </>
  );
}
