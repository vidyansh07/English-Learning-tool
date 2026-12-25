"use client";
/** Three Listeners: the same idea for a child, a client and an engineer, then all three side by side. */
import { useMemo, useState } from "react";
import { Button, Card, Icon, Segmented } from "@/components/ui";
import { TalkBox, type Spoken } from "@/components/talk/TalkBox";
import type { JargonEntry } from "@/content/schema";
import { gameById } from "@/engine/games";
import { sample } from "@/engine/random";
import { ratingOf, targetLevel } from "@/engine/rating";
import { useFacts } from "@/lib/useFacts";
import { useReady, useSettings, useStore } from "@/store/store";
import type { GameProps } from "./contract";
import { GameIntro, GameResult, GameTop } from "./GameFrame";
import { Loading, Mark, PackProblem, TooShort } from "./speaking/GameParts";
import { useAnswer, usePack, useScreenTop, type Answer } from "./speaking/hooks";
import { Bench, CompareTable, Question, Transcripts } from "./speaking/ListenerParts";
import { changes, LISTENERS, measure, storyIdeas, termIdea, type Idea, type ListenerId } from "./speaking/listeners";
import { TabooReveal } from "./speaking/TabooReveal";
import l from "./speaking/listeners.module.css";
import s from "./speaking/speaking.module.css";

const GAME = gameById("three-listeners")!, SECONDS = 30;

export default function ThreeListeners(props: GameProps) {
  const ready = useReady(), { items, error, retry } = usePack("jargon");
  return <><GameTop title={GAME.title} exitHref={props.exitHref} />{error ? <PackProblem retry={retry} /> : !ready || !items ? <Loading /> : <Game all={items} {...props} />}</>;
}

function Game({ all, params, exitHref, onDone }: GameProps & { all: JargonEntry[] }) {
  const profile = useFacts(), { timers, noMic } = useSettings(), answer = useAnswer(), own = useMemo(() => storyIdeas(profile), [profile]);
  const deal = (old: Idea[] = []) => {
    const st = useStore.getState(), cap = Math.min(5, Math.max(2, targetLevel(ratingOf(st.ratings, "simplify")) + 1));
    return sample(all.filter((j) => j.level <= cap && !old.some((o) => o.id === j.id)), 3).map(termIdea);
  };
  const [terms, setTerms] = useState(() => { const t = deal(), wish = all.find((j) => j.id === params.id); return wish ? [termIdea(wish), ...t.slice(0, 2)] : t; });
  const [kind, setKind] = useState<"terms" | "own">("terms"), [idea, setIdea] = useState<Idea>(terms[0]!);
  const [step, setStep] = useState<"intro" | "idea" | "talk" | "end">("intro"), [turn, setTurn] = useState(0), [short, setShort] = useState(false);
  const [answers, setAnswers] = useState<Partial<Record<ListenerId, Answer>>>({});
  const who = LISTENERS[turn]!, heard = new Set(Object.keys(answers) as ListenerId[]);
  useScreenTop(`${step}${turn}`);

  const next = (got: Partial<Record<ListenerId, Answer>>) => { setShort(false); if (turn < 2) setTurn(turn + 1); else setStep(Object.keys(got).length ? "end" : "idea"); };
  const done = (spoken: Spoken) => {
    const a = answer(spoken, { game: GAME.id, title: `${idea.label}, for ${who.id === "child" ? "a ten-year-old" : who.id === "client" ? "a client" : "an engineer"}`, keyPoints: [...idea.points, who.point], level: idea.level, skill: "simplify" });
    if (!a) { setShort(true); return; }
    const got = { ...answers, [who.id]: a };
    setAnswers(got); next(got);
  };
  const begin = () => { setAnswers({}); setTurn(0); setShort(false); setStep("talk"); };
  const again = () => { const t = deal(terms); setTerms(t); setIdea(t[0]!); setKind("terms"); setAnswers({}); setTurn(0); setStep("idea"); };

  if (step === "intro") return <GameIntro game={GAME} onStart={() => setStep("idea")} startLabel="Choose an idea"><Bench now={null} heard={new Set()} /></GameIntro>;
  if (step === "idea") {
    const ideas = kind === "own" ? own : terms;
    return (
      <div className={s.screen}>
        <div className="stack-s"><h2>What will you explain three times?</h2><p className="muted">Same truth, different words.{timers && !noMic && " Thirty seconds for each listener."}</p></div>
        <Segmented label="Kind of idea" value={kind} options={[{ value: "terms", label: "A business term" }, { value: "own", label: "My own work" }]} onChange={(k) => { setKind(k); setIdea((k === "own" ? own : terms)[0]!); }} />
        <div className={l.ideas}>{ideas.map((x) => <button key={x.id} type="button" className={l.idea} aria-pressed={x.id === idea.id} onClick={() => setIdea(x)}>{x.label}{x.id === idea.id && <Icon name="check" />}</button>)}</div>
        {kind === "terms" && <div><Button colour="plain" size="small" icon="shuffle" className={s.pull} onClick={() => { const t = deal(terms); setTerms(t); setIdea(t[0]!); }}>Three other terms</Button></div>}
        <Bench now={null} heard={new Set()} />
        <div className={s.foot}><Button size="big" wide onClick={begin}>Meet Ruby first</Button></div>
      </div>
    );
  }
  if (step === "talk") return (
    <div className={s.screen}>
      <div><Bench now={who.id} heard={heard} /><Question who={who.id} text={idea.asks[who.id]} tip={who.tip} /></div>
      <TalkBox key={who.id} maxSeconds={timers ? SECONDS : undefined} onDone={done} startLabel={`Tap and answer ${who.name}`} />
      <TooShort show={short} />
      <div className={s.tail}><Button colour="plain" onClick={() => next(answers)}>Skip {who.name}</Button></div>
    </div>
  );
  const told = LISTENERS.flatMap((x) => (answers[x.id] ? [measure(x.id, answers[x.id]!.spoken.text, answers[x.id]!.report, all)] : []));
  const notes = changes(told, idea.entry && idea.label), good = notes.filter((n) => n.ok).length, score = notes.length ? (good / notes.length) * (told.length / 3) : 0;
  return (
    <GameResult game={GAME} mood={score >= 0.75 ? "wow" : score >= 0.4 ? "happy" : "thinking"} sound={score >= 0.5 ? "win" : null}
      title={told.length < 3 ? `${told.length} of 3 listeners answered` : good === notes.length ? "Three listeners, three languages" : notes.some((n) => n.copied) ? "One idea, and the same words for everyone" : good >= notes.length / 2 ? "Same idea, three ways" : "One idea, told three times"}
      line={`You explained: ${idea.label}.`} onAgain={again} onContinue={onDone && (() => onDone(score))} exitHref={exitHref}
      below={idea.entry && <TabooReveal entry={idea.entry} />}>
      <div className="stack">
        <Card className="stack-s"><h3>What changed</h3>{[...notes].sort((a, b) => Number(a.ok) - Number(b.ok)).map((n) => <Mark key={n.text} ok={n.ok}>{n.text}</Mark>)}<div style={{ marginTop: 8 }}><Button colour="quiet" icon="refresh" onClick={begin}>Explain {idea.entry ? `"${idea.label}"` : "it"} again</Button></div></Card>
        <Transcripts told={told} answers={answers} idea={idea} />
        <Card><CompareTable told={told} />{told.some((t) => t.estimated) && <p className="muted small" style={{ marginTop: 10 }}>&ldquo;About&rdquo; is an estimate, because speech-to-text leaves out most full stops.</p>}</Card>
      </div>
    </GameResult>
  );
}
