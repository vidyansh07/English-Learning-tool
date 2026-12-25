"use client";
/** A fresh round written by AI from one group of the learner's mistakes. */
import { useCallback, useEffect, useRef, useState } from "react";
import { Animal } from "@/components/art/Animal";
import { SessionPlayer } from "@/components/exercise/SessionPlayer";
import { Button, Empty, LinkButton, Skeleton } from "@/components/ui";
import type { Exercise } from "@/engine/types";
import { askAi, useAi } from "@/lib/ai";
import { snapshot, useReady, useStore } from "@/store/store";
import { drillTopic, toExercises, type DrillTopic } from "./drill";
import s from "./notebook.module.css";

const HOME = "/progress/mistakes";
type Phase = { at: "asking" } | { at: "ready"; list: Exercise[]; n: number } | { at: "failed"; message: string };
export function AiDrill() {
  const ready = useReady(), ai = useAi();
  // Chosen once: answering must not change the topic halfway.
  const [topic, setTopic] = useState<DrillTopic | null | undefined>(undefined);
  useEffect(() => { if (ready) setTopic((t) => (t === undefined ? drillTopic(snapshot(useStore.getState())) : t)); }, [ready]);
  if (!ready || topic === undefined || (ai.checking && !ai.ready)) return <div className="stack" aria-busy="true"><Skeleton h={60} /><Skeleton h={320} /></div>;
  if (!topic) return <Empty title="Your notebook is empty" action={<LinkButton href="/play/daily">Play the daily mix</LinkButton>}>A drill needs at least one mistake to learn from.</Empty>;
  if (!ai.ready) return <><h1 className="sr">A new drill</h1><Empty title="The AI coach is not connected" action={<div className="row-wrap" style={{ justifyContent: "center" }}><LinkButton href={`/play/fix?tag=${encodeURIComponent(topic.tag)}&from=${HOME}`}>Practise without AI</LinkButton><LinkButton href="/settings#ai" colour="quiet">Open AI settings</LinkButton></div>}>You can still practise {topic.label} with the questions in the app.</Empty></>;
  return <Drill topic={topic} />;
}
function Drill({ topic }: { topic: DrillTopic }) {
  const [phase, setPhase] = useState<Phase>({ at: "asking" }), running = useRef<AbortController>(undefined);
  const ask = useCallback(async () => {
    running.current?.abort();
    const stop = (running.current = new AbortController()), stamp = Date.now();
    setPhase({ at: "asking" });
    try {
      const { items } = await askAi("drill", { mistakes: topic.mistakes.map(({ wrong, right, why }) => ({ wrong: wrong.slice(0, 400), right: right.slice(0, 400), why: why.slice(0, 300) })) }, stop.signal);
      if (stop.signal.aborted) return;
      const list = toExercises(items, topic, stamp);
      setPhase(list.length ? { at: "ready", list, n: stamp } : { at: "failed", message: "The AI wrote questions with unclear answers, so I threw them away. Try again." });
    } catch (e) { if (!stop.signal.aborted) setPhase({ at: "failed", message: (e as Error).message }); }
  }, [topic]);
  useEffect(() => { void ask(); return () => running.current?.abort(); }, [ask]);

  if (phase.at === "asking") return <div className={s.wait} role="status"><Animal name="echidna" mood="thinking" size={140} title="Quill" /><h1 style={{ fontSize: "1.6rem" }}>Quill is writing new questions</h1><p className="muted">All of them are about {topic.label}, from your own mistakes. This takes a few seconds.</p><LinkButton href={HOME} colour="plain">Stop</LinkButton></div>;
  if (phase.at === "failed") return <Empty title="No new drill this time" action={<div className="row-wrap" style={{ justifyContent: "center" }}><Button icon="refresh" onClick={() => void ask()}>Try again</Button><LinkButton href={`/play/fix?tag=${encodeURIComponent(topic.tag)}&from=${HOME}`} colour="quiet">Practise without AI</LinkButton></div>}>{phase.message}</Empty>;
  return <SessionPlayer key={phase.n} game="ai-drill" title={`New drill: ${topic.label}`} exercises={phase.list} noCard exitHref={HOME} onAgain={() => void ask()} />;
}
