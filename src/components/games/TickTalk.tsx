"use client";
/** Tick & Talk: sixty seconds, one topic, six words to use. */
import { useEffect, useMemo, useRef, useState } from "react";
import { holdBadges } from "@/components/exercise/NewBadges";
import { Button, Chip } from "@/components/ui";
import { TalkBox, type Spoken } from "@/components/talk/TalkBox";
import type { WordEntry } from "@/content/schema";
import { fillSlots } from "@/content/slots";
import { gameById } from "@/engine/games";
import { ratingOf, targetLevel } from "@/engine/rating";
import { mentions } from "@/engine/text";
import { playSound } from "@/lib/sfx";
import { useFacts } from "@/lib/useFacts";
import { useReady, useSettings, useStore } from "@/store/store";
import type { GameProps } from "./contract";
import { GameIntro, GameTop } from "./GameFrame";
import { Loading, PackProblem, TooShort, TopicBubble } from "./speaking/GameParts";
import { useAnswer, usePack, useScreenTop, type Answer } from "./speaking/hooks";
import { TalkResult } from "./speaking/TalkResult";
import { pickTopic, type Topic } from "./speaking/topics";
import { pickWords } from "./speaking/tools";
import { WordReview, WordTickets } from "./speaking/WordTickets";
import s from "./speaking/speaking.module.css";

const GAME = gameById("tick-talk")!, SECONDS = 60, BONUS = 20;

export default function TickTalk({ params, exitHref, onDone }: GameProps) {
  const ready = useReady(), { items, error, retry } = usePack("words");
  return (
    <>
      <GameTop title={GAME.title} exitHref={exitHref} />
      {error ? <PackProblem retry={retry} /> : !ready || !items ? <Loading /> : <Round words={items} params={params} exitHref={exitHref} onDone={onDone} />}
    </>
  );
}

function Round({ words, params, exitHref, onDone }: GameProps & { words: WordEntry[] }) {
  const profile = useFacts(), { timers, noMic } = useSettings(), talks = useStore((st) => st.talks), finishGame = useStore((st) => st.finishGame);
  const answer = useAnswer();
  const [step, setStep] = useState<"intro" | "plan" | "talk" | "done">("intro");
  const newTopic = (old?: Topic) => pickTopic({ stage: params.stage, skill: params.skill, profile, avoid: [...(old ? [old.id] : []), ...talks.slice(-20).map((t) => t.title)] });
  const newWords = (old: WordEntry[] = []) => {
    const st = useStore.getState(), met = new Set(Object.keys(st.cards).map((c) => c.split(":")[0]!));
    return pickWords(words, Math.min(5, Math.max(3, targetLevel(ratingOf(st.ratings, "words")) + 1)), met, new Set(old.map((w) => w.id)));
  };
  const [topic, setTopic] = useState(() => newTopic()), [six, setSix] = useState(() => newWords());
  const [hits, setHits] = useState(0), [short, setShort] = useState(false), [result, setResult] = useState<(Answer & { used: Set<string> }) | null>(null);
  const heard = useRef(0), targets = useMemo(() => six.map((w) => w.word), [six]);
  const text = fillSlots(topic.text, profile), start = fillSlots(topic.start, profile);
  useScreenTop(step);
  useEffect(() => { if (step === "talk") { heard.current = 0; setHits(0); } }, [step]);

  const live = (said: string) => {
    const n = targets.filter((t) => mentions(said, t)).length;
    if (n > heard.current) playSound(n === targets.length ? "combo" : "right");
    heard.current = n; setHits(n);
  };
  const done = (spoken: Spoken) => {
    const a = answer(spoken, { game: GAME.id, title: text, targets, level: Math.max(2, Math.round(six.reduce((t, w) => t + w.level, 0) / six.length)) });
    if (!a) { setShort(true); return; }
    const used = new Set(a.report.targets.filter((t) => t.hit).map((t) => t.word));
    finishGame({ game: GAME.id, skill: "words", level: 3, score: used.size / targets.length, ms: 0, xp: used.size === targets.length ? BONUS : 0, tag: "game:tick-talk", tagLabel: "using new words while you speak" });
    holdBadges();
    setResult({ ...a, used }); setStep("done");
  };
  const again = () => { setTopic(newTopic(topic)); setSix(newWords(six)); setResult(null); setShort(false); setStep("plan"); };

  if (step === "intro") return <GameIntro game={GAME} onStart={() => setStep("plan")} startLabel="Show me the topic" />;
  if (step === "plan") return (
    <div className={s.screen}>
      <TopicBubble coach="roo" text={text} start={start} mood="happy"><Button colour="plain" size="small" icon="shuffle" className={s.inBubble} onClick={() => setTopic(newTopic(topic))}>Another topic</Button></TopicBubble>
      <section>
        <div className={s.h}><h2>Use these six words</h2><Button colour="plain" size="small" icon="shuffle" onClick={() => setSix(newWords(six))}>Swap</Button></div>
        <WordTickets words={six} />
      </section>
      <div className={s.foot}><Button size="big" wide icon={noMic ? "pen" : "clock"} onClick={() => { setShort(false); setStep("talk"); }}>{noMic ? "Start writing" : timers ? `Start the ${SECONDS} seconds` : "Start talking"}</Button></div>
    </div>
  );
  if (step === "talk") return (
    <div className={s.screen}>
      <TopicBubble coach="roo" text={text} start={start} mood={hits === 6 ? "wow" : hits ? "happy" : "calm"} size={60} />
      <TalkBox autoStart targets={targets} maxSeconds={timers ? SECONDS : undefined} onLive={live} onDone={done} />
      <p className={s.count} role="status">{hits === 6 ? `All six. ${BONUS} bonus XP when you finish.` : hits ? `${hits} of 6 used. ${6 - hits === 1 ? "One word left." : `${6 - hits} words left.`}` : ""}</p>
      <TooShort show={short} />
      <div className={s.tail}><Button colour="plain" icon="back" onClick={() => setStep("plan")}>Back to the words</Button></div>
    </div>
  );
  const { used, report, spoken } = result!, all = used.size === six.length;
  return (
    <TalkResult coach={GAME.coach} mood={all ? "wow" : used.size >= 3 ? "happy" : "thinking"} sound={used.size >= 3 ? "win" : null}
      title={all ? "All six words" : used.size ? `${used.size} of 6 words` : "No words ticked this time"}
      line={all ? "You made them fit your own story. That is how a word becomes yours." : used.size >= 3 ? "Good reach. The others are at the end, each in a real sentence." : "Next time, pick two words first and build your sentences around them."}
      report={report} spoken={spoken} task={`${text} Use these words: ${targets.join(", ")}.`}
      facts={<><Chip colour="jacaranda">{used.size}/6 words used</Chip>{all && <Chip colour="wattle" icon="gem">{BONUS} bonus XP</Chip>}</>}
      onAgain={again} onContinue={onDone && (() => onDone(0.5 * (used.size / six.length) + 0.5 * (report.overall / 100)))} exitHref={exitHref}
      more={<Button colour="quiet" wide onClick={() => { setResult(null); setStep("talk"); }}>Same topic</Button>}
      below={<WordReview words={six} used={used} />} />
  );
}
