"use client";
/** Client Chat: a scripted call with a practice client. Free and offline. */
import { useMemo, useRef, useState } from "react";
import { holdBadges } from "@/components/exercise/NewBadges";
import { Button, Empty, Skeleton } from "@/components/ui";
import type { Scenario } from "@/content/schema";
import { ratingOf, targetLevel } from "@/engine/rating";
import { useFacts } from "@/lib/useFacts";
import { useReady, useSettings, useStore } from "@/store/store";
import type { GameProps } from "./contract";
import { GameTop } from "./GameFrame";
import { CallBrief, type Mode } from "./client/CallBrief";
import { CallPicker } from "./client/CallPicker";
import { ChatResult } from "./client/ChatResult";
import { Conversation } from "./client/Conversation";
import { bestChats, chatTag, firstName, nextScenario, personalise, skillFor, trustAfter, WIN_TRUST, type Answer } from "./client/logic";
import { VoiceToggle } from "./client/VoiceToggle";
import { usePractice } from "./client/usePractice";

type Step = { at: "pick" } | { at: "brief" | "call"; scenario: Scenario } | { at: "end"; scenario: Scenario; answers: Answer[] };

export default function ClientChat(props: GameProps) {
  const { data, error, retry } = usePractice(), ready = useReady();
  if (error) return <><GameTop title="Client Chat" exitHref={props.exitHref} /><Empty title="The calls did not load" action={<Button onClick={retry}>Try again</Button>}>Check your internet connection. Once loaded, they also work offline.</Empty></>;
  if (!data || !ready) return <><GameTop title="Client Chat" exitHref={props.exitHref} /><div className="stack"><Skeleton h={260} /><Skeleton h={120} /></div></>;
  return <Chat {...props} practice={data} />;
}

function Chat({ params, exitHref, onDone, practice }: GameProps & { practice: NonNullable<ReturnType<typeof usePractice>["data"]> }) {
  const settings = useSettings(), attempts = useStore((st) => st.attempts), ratings = useStore((st) => st.ratings), finishGame = useStore((st) => st.finishGame);
  const best = useMemo(() => bestChats({ attempts }), [attempts]);
  const level = targetLevel(ratingOf(ratings, "structure"));
  // Opened from a link or a lesson: go straight to the call.
  const [step, setStep] = useState<Step>(() => {
    const pool = practice.scenarios.filter((x) => (!params.stage || x.stage === params.stage) && (!params.persona || x.persona === params.persona));
    const chosen = practice.scenarios.find((x) => x.id === params.id) ?? (onDone || params.persona ? nextScenario(pool.length ? pool : practice.scenarios, best, level) : undefined);
    return chosen ? { at: "brief", scenario: chosen } : { at: "pick" };
  });
  const me = useFacts(), scenario = useMemo(() => ("scenario" in step ? personalise(step.scenario, me) : null), [step, me]);
  const [mode, setMode] = useState<Mode>("pick"), [voice, setVoice] = useState(!settings.noAudio), [round, setRound] = useState(0), [talked, setTalked] = useState(false);
  const started = useRef(0), saved = useRef(false), told = useRef(false);

  const go = (next: Step) => { setStep(next); window.scrollTo({ top: 0 }); };
  const start = (scenario: Scenario) => { started.current = Date.now(); saved.current = false; setTalked(false); setRound((r) => r + 1); go({ at: "call", scenario }); };
  const end = (scenario: Scenario, answers: Answer[]) => {
    if (saved.current) return;
    saved.current = true;
    const trust = trustAfter(answers), points = answers.reduce((n, a) => n + a.quality * (a.own ? 7 : 5), 0);
    finishGame({ game: "client-chat", skill: skillFor(scenario.stage), level: scenario.level, score: trust / 100, ms: Date.now() - started.current, xp: 5 + points + (trust >= WIN_TRUST ? 10 : 0), tag: chatTag(scenario.id), tagLabel: scenario.title });
    holdBadges();
    go({ at: "end", scenario, answers });
  };
  const other = () => go({ at: "pick" });
  const persona = scenario && practice.personaOf(scenario);
  return (
    <>
      <GameTop title={step.at === "call" ? `Call with ${firstName(persona!)}` : "Client Chat"} exitHref={exitHref} leave={step.at === "call" && talked ? "This call is not finished, so it does not count yet. It takes only a minute more." : undefined}>{step.at === "call" && <VoiceToggle on={voice} onChange={setVoice} />}</GameTop>
      {step.at === "pick" && <CallPicker practice={practice} best={best} level={level} stage={params.stage} onPick={(x) => go({ at: "brief", scenario: x })} />}
      {scenario && persona && step.at === "brief" && <CallBrief scenario={scenario} persona={persona} mode={mode} setMode={setMode} voice={voice} setVoice={setVoice} onStart={() => start(scenario)} onOther={onDone ? undefined : other} />}
      {scenario && persona && step.at === "call" && <Conversation key={round} scenario={scenario} persona={persona} mode={mode} setMode={setMode} voice={voice} onAnswer={() => setTalked(true)} onEnd={(answers) => end(scenario, answers)} />}
      {scenario && persona && step.at === "end" && <ChatResult scenario={scenario} persona={persona} answers={step.answers} exitHref={exitHref} onAgain={() => start(scenario)} onOther={other} onContinue={onDone && (() => { if (!told.current) { told.current = true; onDone(trustAfter(step.answers) / 100); } })} />}
    </>
  );
}
