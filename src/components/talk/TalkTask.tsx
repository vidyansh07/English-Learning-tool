"use client";
/** One full speaking (or writing) task from a blueprint: plan, speak, scorecard. */
import { useEffect, useMemo, useRef, useState } from "react";
import { CoachSays } from "@/components/art/CoachSays";
import { NewBadges } from "@/components/exercise/NewBadges";
import { Button, Card, Chip, SayButton } from "@/components/ui";
import type { Blueprint } from "@/content/schema";
import { fillSlots, SLOT_INFO } from "@/content/slots";
import { TooShort } from "@/components/games/speaking/GameParts";
import { useAnswer, useScreenTop, type Answer } from "@/components/games/speaking/hooks";
import { WriteBox } from "@/components/games/speaking/WriteBox";
import { useFacts } from "@/lib/useFacts";
import { useSettings, useStore } from "@/store/store";
import { Scorecard } from "./Scorecard";
import { TalkBox, type Spoken } from "./TalkBox";
import s from "./task.module.css";

export interface TalkTaskProps { blueprint: Blueprint; /** Saved as the game name. */ game: string; /** Called once per scored answer with 0–1. */ onScored?: (score: number) => void; /** Inside a lesson: shows Continue. */ onContinue?: () => void }

/** With the model in view it is practice, not recall: the score reported to a lesson stops at this. */
const HELPED_CAP = 0.9;
const CHANNEL = { call: "On a call", video: "On video", pitch: "In person", email: "By email", whatsapp: "On WhatsApp" } as const;

export function TalkTask({ blueprint: b, game, onScored, onContinue }: TalkTaskProps) {
  const profile = useFacts(), { timers } = useSettings(), mine = useStore((st) => st.scripts[b.id]?.text), talks = useStore((st) => st.talks), answer = useAnswer();
  const writing = b.channel === "email" || b.channel === "whatsapp";
  const fill = (t: string) => fillSlots(t, profile);
  const model = mine?.trim() || fill(b.script), words = useMemo(() => b.powerWords.map((w) => fillSlots(w, profile)), [b, profile]);
  const [step, setStep] = useState<"plan" | "talk" | "score">("plan"), [byVoice, setByVoice] = useState(!writing), [help, setHelp] = useState(false), [helped, setHelped] = useState(false);
  const [short, setShort] = useState(false), [result, setResult] = useState<(Answer & { before: number | null }) | null>(null), draft = useRef(""), [checked, setChecked] = useState<number | null>(null);
  useScreenTop(step);
  useEffect(() => { setStep("plan"); setHelp(false); setHelped(false); setShort(false); setResult(null); setByVoice(!writing); draft.current = ""; }, [b.id, writing]);

  const done = (spoken: Spoken) => {
    // Only quick estimates are compared with quick estimates: the AI coach marks more strictly.
    const before = talks.filter((t) => t.title === b.title && !t.ai).at(-1)?.overall ?? null;
    const a = answer(spoken, { game, title: b.title, keyPoints: b.keyPoints, targets: words, level: b.level, skill: "structure" });
    if (!a) { setShort(true); return; }
    draft.current = spoken.typed ? spoken.text : "";
    setChecked(null); setResult({ ...a, before }); setStep("score");
    const score = a.report.overall / 100;
    onScored?.(helped ? Math.min(HELPED_CAP, score) : score);
  };
  const toggleHelp = () => { if (!help) setHelped(true); setHelp(!help); };
  const start = () => { setShort(false); setHelp(false); setStep("talk"); };
  const retry = () => { setResult(null); setHelped(false); start(); };
  const modelCard = <Card className="stack-s"><div className="between"><h3>{mine ? "Your own script" : "One strong version"}</h3><SayButton text={model} slow /></div><p className={s.model}>{model}</p></Card>;
  const helpButton = <Button colour="plain" size="small" icon="bulb" aria-expanded={help} onClick={toggleHelp}>{help ? "Hide the model" : "Show the model"}</Button>;

  if (step === "plan") return (
    <div className={s.task}>
      <CoachSays coach="kooka" mood="happy" size={78}>
        <p className={s.goal}>{fill(b.goal)}</p>
        <p className="muted" style={{ marginTop: 6 }}>{fill(b.when)}</p>
        <div className="row-wrap" style={{ marginTop: 10 }}><Chip icon={writing ? "pen" : "mic"}>{CHANNEL[b.channel]}</Chip><Chip icon="clock">{writing ? "A short read" : `About ${b.seconds} seconds`}</Chip></div>
      </CoachSays>
      <div className={s.plan}>
        <section>
          <h2 style={{ marginBottom: 14 }}>Your plan</h2>
          <ol className={s.steps}>{b.steps.map((x, i) => <li key={x.label}><span className={s.no} aria-hidden>{i + 1}</span><div><strong>{x.label}</strong><p className="muted">{fill(x.purpose)}</p><p className={s.starter}>&ldquo;{fill(x.starter)}&rdquo;</p></div></li>)}</ol>
        </section>
        <div className="stack">
          <section><h2>Words with power</h2><div className={s.words}>{words.map((w) => <Chip key={w} colour="jacaranda">{w}</Chip>)}</div></section>
          <div className="stack-s"><div style={{ marginLeft: -12 }}>{helpButton}</div>{help ? modelCard : <p className="muted small">Try it from the plan first. Reading the model counts as help{onContinue ? ", so this round can earn two stars at most" : ""}.</p>}</div>
        </div>
      </div>
      <div className={s.foot}><Button size="big" wide icon={writing ? "pen" : "mic"} onClick={start}>{writing ? "Write it" : "I'm ready to speak"}</Button></div>
    </div>
  );
  if (step === "talk") return (
    <div className={s.task}>
      <div><h2>{fill(b.prompt)}</h2>{!writing && <p className="muted" style={{ marginTop: 6 }}>Aim for about {b.seconds} seconds.</p>}</div>
      <div className={s.stage}>
        <ol className={s.cues} aria-label="Your plan">{b.steps.map((x, i) => <li key={x.label}><span className={s.no} aria-hidden>{i + 1}</span><span><strong>{x.label}</strong> <span className="muted">{fill(x.starter)}</span></span></li>)}</ol>
        {help && modelCard}
        {byVoice ? <TalkBox onDone={done} targets={words} maxSeconds={timers ? Math.round(b.seconds * 1.5) : undefined} /> : <WriteBox kind={b.channel === "email" ? "email" : "whatsapp"} to={profile.client?.trim() || SLOT_INFO.client.sample} targets={words} onDone={done} draft={draft.current} />}
        <TooShort show={short} />
      </div>
      <div className={s.back}>
        <Button colour="plain" size="small" icon="back" onClick={() => setStep("plan")}>Back to the plan</Button>
        {helpButton}
        {writing && <Button colour="plain" size="small" icon={byVoice ? "pen" : "mic"} onClick={() => setByVoice(!byVoice)}>{byVoice ? "Write it instead" : "Say it instead"}</Button>}
      </div>
    </div>
  );
  const { report, spoken, before } = result!, good = report.overall >= 70, up = before === null ? null : report.overall - before;
  const head = checked !== null ? { title: checked === report.overall ? "The coach agrees with the score" : `Checked: ${checked}, not ${report.overall}`, line: "The AI coach read every sentence, so trust its notes more than my quick check." }
    : up === null ? { title: good ? "A solid first go" : "A first draft to build on", line: "Say it once more, and it will start to feel like yours." }
    : up > 0 ? { title: `Up ${up} ${up === 1 ? "point" : "points"} from last time`, line: "The practice is showing. Keep the plan and fix the next thing." }
    : { title: up === 0 ? "The same score as last time" : `Last time you had ${before}`, line: "Change one sentence, then go again." };
  return (
    <div className={s.task}>
      <CoachSays coach="kooka" mood={checked === null && (good || (up ?? 0) >= 5) ? "wow" : "happy"} size={78}>
        <h2 role="status">{head.title}</h2>
        <p style={{ marginTop: 4 }}>{head.line}{helped && " You used the model, so try the next round without it."}</p>
      </CoachSays>
      <Scorecard report={report} spoken={spoken} keyPoints={b.keyPoints} model={model} task={`${fill(b.prompt)} Goal: ${fill(b.goal)}`} onChecked={setChecked} badges={<NewBadges />}
        actions={<>{onContinue && <Button onClick={onContinue}>Continue</Button>}<Button colour={onContinue ? "quiet" : "lagoon"} icon="refresh" onClick={retry}>Try again</Button><Button colour="plain" onClick={() => { setResult(null); setHelped(false); setHelp(false); setStep("plan"); }}>See the plan</Button></>} />
    </div>
  );
}
