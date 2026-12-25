"use client";
/** A scripted call: the client speaks, you answer, trust moves, and you see why. */
import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Icon, tone } from "@/components/ui";
import type { Persona, Scenario } from "@/content/schema";
import { FixList } from "@/components/talk/parts";
import { checkGrammar } from "@/engine/grammar-check";
import { shuffle } from "@/engine/random";
import { buzz, playSound } from "@/lib/sfx";
import { speak, stopSpeaking } from "@/lib/speech/tts";
import { useStore } from "@/store/store";
import { AnswerBox } from "./AnswerBox";
import { ClientStage } from "./ClientStage";
import { BestLine, ClientLine, YourLine } from "./Lines";
import { faceFor, firstName, judgeOwnWords, OWN_TITLE, ownReaction, QUALITY_INFO, START_TRUST, trustAfter, trustChange, type Answer } from "./logic";
import type { Mode } from "./CallBrief";
import { bringIntoView } from "./scroll";
import s from "./client.module.css";

interface Props { scenario: Scenario; persona: Persona; mode: Mode; setMode: (m: Mode) => void; voice: boolean; /** An answer was given: from now on, leaving loses something. */ onAnswer: () => void; onEnd: (answers: Answer[]) => void }

export function Conversation({ scenario, persona, mode, setMode, voice, onAnswer, onEnd }: Props) {
  const turns = scenario.turns, name = firstName(persona), addMistakes = useStore((st) => st.addMistakes);
  const [answers, setAnswers] = useState<Answer[]>([]), [at, setAt] = useState(0), [typing, setTyping] = useState(false);
  const turn = turns[at]!, answer = answers[at];
  const options = useMemo(() => turns.map((t) => shuffle(t.options)), [turns]);
  const trust = answers.length ? trustAfter(answers) : START_TRUST;
  const lineRef = useRef<HTMLDivElement>(null), mineRef = useRef<HTMLDivElement>(null), footRef = useRef<HTMLDivElement>(null);

  const reaction = (a: Answer) => a.option?.reaction ?? ownReaction(persona.mood, a.quality);
  // Each new client line: bring it into view and say it.
  useEffect(() => {
    if (at > 0) bringIntoView(lineRef.current, "start");
    if (voice) void speak(turn.client);
    return stopSpeaking;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at]);
  useEffect(() => { if (!voice) stopSpeaking(); }, [voice]);
  useEffect(() => { if (answer) { footRef.current?.querySelector("button")?.focus({ preventScroll: true }); bringIntoView(mineRef.current, "start"); } }, [answer]);

  const commit = (a: Omit<Answer, "change">) => {
    if (answers.length > at) return;
    const done = { ...a, change: trustChange(a.quality, turns.length, Boolean(a.own)) };
    setAnswers([...answers, done]); onAnswer();
    if (a.own) addMistakes(checkGrammar(a.text).slice(0, 4).map(({ wrong, right, why, tag }) => ({ wrong, right, why, tag, source: "talk" as const })));
    playSound(a.quality === 0 ? "wrong" : "right");
    if (a.quality === 0) buzz([20, 50, 20]); else buzz();
    if (voice) void speak(reaction(done));
  };
  const next = () => { if (at + 1 < turns.length) setAt(at + 1); else onEnd(answers); };

  // Number keys 1 to 3 pick a reply.
  const pickRef = useRef<(i: number) => void>(() => {});
  pickRef.current = (i) => { const o = options[at]![i]; if (o && !answer && mode === "pick") commit({ quality: o.quality, text: o.text, option: o }); };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest?.("input, textarea")) return; if ("123".includes(e.key)) pickRef.current(Number(e.key) - 1); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className={s.talk}>
      <ClientStage persona={persona} trust={trust} change={answer?.change} changeKey={answers.length} mood={faceFor(trust, answer?.change)}><span className="muted small num">{at + 1} of {turns.length}</span></ClientStage>
      <div className={s.lines}>
        {turns.slice(0, at).map((t, i) => <div key={i} className={`stack ${s.past}`}><ClientLine persona={persona} text={t.client} /><YourLine text={answers[i]!.text} /><ClientLine persona={persona} text={reaction(answers[i]!)} /></div>)}
        <div className="stack" key={at}>
          <ClientLine ref={lineRef} persona={persona} text={turn.client} latest />
          {answer && <YourLine ref={mineRef} text={answer.text} />}
          <div aria-live="polite" className="stack">{answer && <><ClientLine persona={persona} text={reaction(answer)} /><Feedback answer={answer} best={turn.options.find((o) => o.quality === 2)!} /></>}</div>
        </div>
      </div>
      {answer ? (
        <div ref={footRef} className={s.foot}><Button size="big" wide onClick={next}>{at + 1 < turns.length ? "Keep talking" : "See how it went"}</Button></div>
      ) : mode === "pick" ? (
        <div className="stack">
          <h2 className={s.ask}>What do you say?</h2>
          <div className="stack-s">{options[at]!.map((o, i) => <button key={o.text} type="button" className={s.option} onClick={() => pickRef.current(i)}><span className={s.key} aria-hidden="true">{i + 1}</span><span>{o.text}</span></button>)}</div>
          <Button colour="plain" icon="mic" onClick={() => setMode("own")}>Say it yourself</Button>
        </div>
      ) : (
        <OwnWords key={at} name={name} typing={typing} setTyping={setTyping} labels={turn.keyPoints.map((k) => k.label)} onSaid={(text) => { const own = judgeOwnWords(text, turn.keyPoints); commit({ quality: own.quality, text, own }); }} onPick={() => setMode("pick")} />
      )}
    </div>
  );
}

function OwnWords({ name, labels, typing, setTyping, onSaid, onPick }: { name: string; typing: boolean; setTyping: (v: boolean) => void; labels: string[]; onSaid: (text: string) => void; onPick: () => void }) {
  const [hint, setHint] = useState(false);
  return (
    <div className="stack">
      <h2 className={s.ask}>Answer {name} in your own words</h2>
      {hint && <div className={s.hint} style={tone("wattle")}><strong>{name} needs to hear</strong><ul>{labels.map((l) => <li key={l}><Icon name="target" size={18} />{l}</li>)}</ul></div>}
      <AnswerBox typing={typing} setTyping={setTyping} onSay={(sp) => onSaid(sp.text)} maxSeconds={45} />
      <div className="row-wrap" style={{ justifyContent: "center" }}>
        {!hint && <Button colour="quiet" size="small" icon="bulb" onClick={() => setHint(true)}>Give me a hint</Button>}
        <Button colour="plain" size="small" icon="chat" onClick={onPick}>Show three replies</Button>
      </div>
    </div>
  );
}

function Feedback({ answer, best }: { answer: Answer; best: { text: string; why: string } }) {
  const info = QUALITY_INFO[answer.quality], slips = useMemo(() => (answer.own ? checkGrammar(answer.text) : []), [answer]);
  return (
    <div className={s.feedback} style={tone(info.colour)}>
      <h3><Icon name={info.icon} />{answer.own ? OWN_TITLE[answer.quality] : info.title}</h3>
      {answer.own ? <ul className={s.points}>{answer.own.points.map((p) => <li key={p.label}><Icon name={p.hit ? "check" : "x"} size={20} style={{ color: p.hit ? "var(--gum)" : "var(--bottlebrush)" }} /><span>{!p.hit && "I did not hear: "}{p.label}{p.hit && <span className="sr">: heard</span>}</span></li>)}</ul> : <p>{answer.option!.why}</p>}
      {slips.length > 0 && <div className={s.slips}><h4>Fix these</h4><FixList slips={slips} first={2} /></div>}
      {(answer.own || answer.quality < 2) && <BestLine text={best.text} title={answer.own ? "One strong way to say it" : "The strongest reply"}><p className="muted">{best.why}</p></BestLine>}
      {answer.own && answer.quality < 2 && <p className="small">Kooka listens for key words, so it can miss a good point that you said in another way.</p>}
    </div>
  );
}
