"use client";
/** Live Role-Play: speak freely with a client played by AI. */
import { useRef, useState } from "react";
import { Button, Empty, Skeleton } from "@/components/ui";
import { holdBadges } from "@/components/exercise/NewBadges";
import { useScoreTalk } from "@/components/talk/Scorecard";
import type { Spoken } from "@/components/talk/TalkBox";
import type { Persona, Scenario } from "@/content/schema";
import type { TalkReport } from "@/engine/speech";
import { wordCount } from "@/engine/text";
import { useAi } from "@/lib/ai";
import { useReady, useSettings } from "@/store/store";
import type { GameProps } from "./contract";
import { GameTop } from "./GameFrame";
import { LiveResult } from "./client/LiveResult";
import { LiveSetup } from "./client/LiveSetup";
import { LiveTalk } from "./client/LiveTalk";
import { firstName, liveTitle, skillFor } from "./client/logic";
import { wholeAnswer, type LiveCall } from "./client/live";
import { NoAi } from "./client/NoAi";
import { usePractice, type Practice } from "./client/usePractice";
import { VoiceToggle } from "./client/VoiceToggle";

export default function RolePlay(props: GameProps) {
  const { data, error, retry } = usePractice(), ready = useReady();
  if (error) return <><GameTop title="Live Role-Play" exitHref={props.exitHref} /><Empty title="The clients did not load" action={<Button onClick={retry}>Try again</Button>}>Check your internet connection and try again.</Empty></>;
  if (!data?.personas.length || !ready) return <><GameTop title="Live Role-Play" exitHref={props.exitHref} /><Waiting /></>;
  return <Live {...props} practice={data} />;
}
const Waiting = () => <div className="stack"><Skeleton h={220} /><Skeleton h={120} /></div>;

type Step = { at: "setup" } | { at: "call" } | { at: "end"; call: LiveCall; spoken: Spoken; report: TalkReport | null };

function Live({ params, exitHref, onDone, practice }: GameProps & { practice: Practice }) {
  const ai = useAi(), settings = useSettings(), score = useScoreTalk();
  const [scenario, setScenario] = useState<Scenario | undefined>(() => practice.scenarios.find((x) => x.id === params.id));
  const [persona, setPersona] = useState<Persona>(() => practice.personas.find((p) => p.id === (scenario?.persona ?? params.persona)) ?? practice.personas.find((p) => p.difficulty === 2) ?? practice.personas[0]!);
  const [step, setStep] = useState<Step>({ at: "setup" }), [round, setRound] = useState(0);
  const [voice, setVoice] = useState(!settings.noAudio), [tips, setTips] = useState(true);
  const saved = useRef(false), told = useRef(false);

  const go = (next: Step) => { setStep(next); window.scrollTo({ top: 0 }); };
  const start = () => { saved.current = false; setRound((r) => r + 1); go({ at: "call" }); };
  const end = (call: LiveCall) => {
    if (saved.current) return;
    if (!call.lines.some((l) => l.who === "you")) { go({ at: "setup" }); return; }
    saved.current = true;
    const spoken = wholeAnswer(call.lines);
    const report = wordCount(spoken.text) >= 5 ? score(spoken, { game: "role-play", title: liveTitle(persona, scenario), level: scenario?.level ?? persona.difficulty, skill: skillFor(scenario?.stage ?? "intro") }) : null;
    holdBadges();
    go({ at: "end", call, spoken, report });
  };

  // Only the setup screen depends on the AI status, so a short outage never wipes a running call.
  const blocked = step.at === "setup" && !ai.ready;
  return (
    <>
      <GameTop title={step.at === "call" ? `Call with ${firstName(persona)}` : "Live Role-Play"} exitHref={exitHref} leave={step.at === "call" ? "This call gets no score if you leave now. Tap End call to see your scorecard." : undefined}>{step.at === "call" && <VoiceToggle on={voice} onChange={setVoice} />}</GameTop>
      {blocked ? (ai.checking ? <Waiting /> : <NoAi status={ai.status} animal={persona.animal} name={firstName(persona)} />)
        : step.at === "setup" ? <LiveSetup practice={practice} persona={persona} setPersona={setPersona} scenario={scenario} setScenario={setScenario} voice={voice} setVoice={setVoice} tips={tips} setTips={setTips} onStart={start} />
        : step.at === "call" ? <LiveTalk key={round} persona={persona} scenario={scenario} voice={voice} tips={tips} setTips={setTips} onEnd={end} />
        : <LiveResult call={step.call} persona={persona} scenario={scenario} spoken={step.spoken} report={step.report} exitHref={exitHref} onAgain={start} onOther={() => go({ at: "setup" })} onContinue={onDone && (() => { if (!told.current) { told.current = true; onDone((step.report?.overall ?? 0) / 100); } })} />}
    </>
  );
}
