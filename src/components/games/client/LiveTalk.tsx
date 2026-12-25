"use client";
/** A live call: you speak or type, the AI client answers. The conversation survives AI errors. */
import { useCallback, useEffect, useRef, useState } from "react";
import type { Spoken } from "@/components/talk/TalkBox";
import { Button, Icon, Notice } from "@/components/ui";
import type { Persona, Scenario } from "@/content/schema";
import { askAi, AiProblem } from "@/lib/ai";
import type { TaskAnswer } from "@/lib/ai-types";
import { playSound } from "@/lib/sfx";
import { speak, stopSpeaking } from "@/lib/speech/tts";
import { useProfile } from "@/store/store";
import { AnswerBox } from "./AnswerBox";
import { ClientStage } from "./ClientStage";
import { HintCard } from "./HintCard";
import { ClientLine, TypingDots, YourLine } from "./Lines";
import { factsFrom, LIVE_START, liveFace, MAX_YOURS, stageAt, type LiveCall, type LiveLine, type Outcome } from "./live";
import { firstName } from "./logic";
import { bringIntoView } from "./scroll";
import s from "./live.module.css";
import c from "./client.module.css";

export function LiveTalk({ persona, scenario, voice, tips, setTips, onEnd }: { persona: Persona; scenario?: Scenario; voice: boolean; tips: boolean; setTips: (v: boolean) => void; onEnd: (call: LiveCall) => void }) {
  const me = useProfile(), name = firstName(persona);
  const [lines, setLines] = useState<LiveLine[]>([]), [trust, setTrust] = useState(LIVE_START), [change, setChange] = useState<number>(), [mood, setMood] = useState<TaskAnswer<"roleplay">["mood"]>("neutral");
  const [waiting, setWaiting] = useState(true), [problem, setProblem] = useState(""), [over, setOver] = useState<Outcome | null>(null);
  const [typing, setTyping] = useState(false), [hint, setHint] = useState(false), [startTip, setStartTip] = useState(""), [unheard, setUnheard] = useState(false);
  const request = useRef<AbortController | null>(null), bottom = useRef<HTMLDivElement>(null), voiceOn = useRef(voice), trustNow = useRef(LIVE_START);
  voiceOn.current = voice;
  const yours = lines.filter((l) => l.who === "you").length;

  const ask = useCallback(async (now: LiveLine[]) => {
    request.current?.abort();
    const mine = (request.current = new AbortController());
    setWaiting(true); setProblem(""); setUnheard(false);
    try {
      const a = await askAi("roleplay", { persona: persona.id, scenario: scenario?.id, facts: factsFrom(me), turns: now.map((l) => ({ who: l.who, text: l.text.slice(0, 1500) })) }, mine.signal);
      if (mine.signal.aborted) return;
      const reply = a.reply.trim(), count = now.filter((l) => l.who === "you").length;
      if (!reply) throw new AiProblem("The AI sent an empty answer. Try again.", "failed");
      const next = Math.round(Math.min(100, Math.max(0, a.trust)));
      if (count) setChange(next - trustNow.current);
      trustNow.current = next;
      setTrust(next); setMood(a.mood);
      if (count) setLines([...now.slice(0, -1), { ...now.at(-1)!, tip: a.tip.trim() }, { who: "client", text: reply }]);
      else { setStartTip(a.tip.trim()); setLines([{ who: "client", text: reply }]); }
      if (count && (a.finished || count >= MAX_YOURS)) setOver(a.outcome);
      setWaiting(false);
      if (!voiceOn.current) { playSound("tap"); return; }
      await new Promise((f) => setTimeout(f, 80)); // a listen button that comes or goes stops the voice, so first let the new line appear
      if (mine.signal.aborted || !voiceOn.current) return;
      const said = await speak(reply);
      if (said === "unavailable" && voiceOn.current && !mine.signal.aborted) setUnheard(true);
    } catch (e) {
      if (mine.signal.aborted) return;
      setWaiting(false);
      setProblem(e instanceof AiProblem ? e.message : "The AI did not answer. Try again.");
    }
  }, [persona.id, scenario?.id, me]);

  // The client picks up the phone. Strict mode runs this twice, so the first request is cancelled.
  useEffect(() => { void ask([]); return () => { request.current?.abort(); stopSpeaking(); }; /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  useEffect(() => { if (!voice) { stopSpeaking(); setUnheard(false); } }, [voice]);
  useEffect(() => { if (lines.length > 1 || problem || over) bringIntoView(bottom.current, "end"); }, [lines, waiting, problem, over, hint]);

  const say = (spoken: Spoken) => {
    if (waiting) return;
    stopSpeaking(); setHint(false);
    const now: LiveLine[] = [...lines, { who: "you", text: spoken.text.slice(0, 1500), spoken }];
    setLines(now);
    void ask(now);
  };
  const finish = (outcome: Outcome) => { request.current?.abort(); stopSpeaking(); onEnd({ lines, trust, outcome }); };

  return (
    <div className={c.talk}>
      <ClientStage persona={persona} trust={trust} change={change} changeKey={yours} mood={waiting ? "thinking" : liveFace(mood, trust)}>
        <Button size="small" colour="bottlebrush" className={s.hangUp} onClick={() => finish(over ?? "open")}>End call</Button>
      </ClientStage>
      <div className={c.lines} aria-live="polite">
        {scenario && <p className={s.topicLine}><Icon name="target" size={20} />{scenario.goal}</p>}
        {lines.map((l, i) => l.who === "client" ? <ClientLine key={i} persona={persona} text={l.text} latest={i === lines.length - 1} /> : <div key={i} className="stack-s"><YourLine text={l.text} note={l.spoken?.typed ? "Typed" : undefined} />{tips && l.tip && <Tip>{l.tip}</Tip>}</div>)}
        {tips && lines.length === 1 && startTip && <Tip>{startTip}</Tip>}
        {waiting && <TypingDots name={name} />}
        {unheard && !waiting && <p className="muted small">I could not play {name}&rsquo;s voice. Tap the speaker to try again, or read the line.</p>}
      </div>
      {problem && <div className="stack-s"><Notice colour="bottlebrush">{problem} Your conversation is safe.</Notice><div className="row-wrap"><Button icon="refresh" onClick={() => void ask(lines)}>Try again</Button>{yours > 0 && <Button colour="quiet" onClick={() => finish("open")}>End and score the call</Button>}</div></div>}
      {over ? (
        <div className={s.over}><p><strong>{over === "yes" ? `${name} said yes.` : over === "no" ? `${name} said no this time.` : "The call is finished."}</strong></p><Button size="big" wide onClick={() => finish(over)}>See my scorecard</Button></div>
      ) : !waiting && !problem && (
        <div className="stack">
          {hint ? <HintCard stage={stageAt(yours, scenario)} domain={scenario?.domain ?? persona.domain} yours={yours} onClose={() => setHint(false)} /> : <div className="row-wrap" style={{ justifyContent: "center" }}><Button colour="quiet" size="small" icon="bulb" onClick={() => setHint(true)}>Help me start</Button><Button colour="plain" size="small" onClick={() => setTips(!tips)}>{tips ? "Hide coach tips" : "Show coach tips"}</Button></div>}
          <AnswerBox key={lines.length} typing={typing} setTyping={setTyping} onSay={say} maxSeconds={90} startLabel={`Answer ${name}`} />
        </div>
      )}
      <div ref={bottom} className={s.bottom} />
    </div>
  );
}
const Tip = ({ children }: { children: string }) => <p className={s.tip}><Icon name="bulb" size={18} /><span><span className="sr">Coach tip: </span>{children}</span></p>;
