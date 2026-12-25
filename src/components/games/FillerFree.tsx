"use client";
/** Filler Free: how long can you speak before the first "uh"? */
import { useEffect, useMemo, useRef, useState } from "react";
import { holdBadges } from "@/components/exercise/NewBadges";
import { clock, TalkBox, type Spoken } from "@/components/talk/TalkBox";
import { Button, Card, Chip, Notice } from "@/components/ui";
import { fillSlots } from "@/content/slots";
import { gameById } from "@/engine/games";
import { tokens } from "@/engine/text";
import { buzz } from "@/lib/sfx";
import { useFacts } from "@/lib/useFacts";
import { useReady, useStore } from "@/store/store";
import type { GameProps } from "./contract";
import { GameIntro, GameResult, GameTop } from "./GameFrame";
import { Loading, TooShort, TopicBubble } from "./speaking/GameParts";
import { MIN_WORDS, useAnswer, useScreenTop, type Answer } from "./speaking/hooks";
import { SandPit } from "./speaking/SandPit";
import { TalkResult } from "./speaking/TalkResult";
import { pickTopic, type Topic } from "./speaking/topics";
import { aroundFiller, cleanSeconds, CUT_SHORT, firstFiller, jumps, jumpScore } from "./speaking/tools";
import s from "./speaking/speaking.module.css";

const GAME = gameById("filler-free")!;
interface Jump { spoken: Spoken; /** Missing when a filler cut the run short: that is a jump, not a talk. */ report?: Answer["report"]; time: number; /** All words, or the ones before the filler. */ words: number; filler: string | null; around: [string, string, string] | null; /** Best time before this run. */ best: number }

export default function FillerFree(props: GameProps) {
  const ready = useReady();
  return <><GameTop title={GAME.title} exitHref={props.exitHref} />{ready ? <Run {...props} /> : <Loading />}</>;
}

function Run({ params, exitHref, onDone }: GameProps) {
  const profile = useFacts(), talks = useStore((st) => st.talks), attempts = useStore((st) => st.attempts), finishGame = useStore((st) => st.finishGame), answer = useAnswer();
  const runs = useMemo(() => jumps({ talks, attempts }), [talks, attempts]);
  const best = Math.max(0, ...runs);
  const next = (old?: Topic) => pickTopic({ stage: params.stage, skill: params.skill, profile, avoid: [...(old ? [old.id] : []), ...talks.slice(-20).map((t) => t.title)] });
  const [step, setStep] = useState<"intro" | "talk" | "done">("intro");
  const [topic, setTopic] = useState(() => next()), [sec, setSec] = useState(0), [air, setAir] = useState(false), [short, setShort] = useState<{ filler?: string; after?: number } | null>(null), [jump, setJump] = useState<Jump | null>(null);
  const seen = useRef<{ text: string; word: string | null; times: number }>({ text: "", word: null, times: 0 }), quiet = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(quiet.current), []);
  const text = fillSlots(topic.text, profile), start = fillSlots(topic.start, profile);
  useScreenTop(step);

  /** The browser changes its mind about new words, so a filler has to stay for a moment before it counts. */
  const live = (said: string, seconds: number): void | "stop" => {
    if (!seconds) return; // typing: checked at the end
    setSec(seconds); setAir(true); setShort(null);
    clearTimeout(quiet.current); quiet.current = setTimeout(() => setAir(false), 700); // the microphone stopped
    const now = seen.current;
    if (said !== now.text) { const f = firstFiller(said, true); now.times = f && f.word === now.word ? now.times + 1 : 0; now.word = f?.word ?? null; now.text = said; } else if (now.word) now.times++;
    if (now.word && now.times >= 2) { buzz(40); return "stop"; }
  };
  const done = (spoken: Spoken) => {
    const hit = firstFiller(spoken.text), words = tokens(spoken.text).length;
    seen.current = { text: "", word: null, times: 0 };
    if (words < MIN_WORDS) { setShort(hit ? { filler: hit.word, after: hit.at } : {}); setSec(0); return; }
    const time = cleanSeconds(spoken.text, Math.round(spoken.seconds)), base = { spoken, time, words: hit && !spoken.typed ? hit.at : words, filler: hit?.word ?? null, around: hit && aroundFiller(spoken.text, hit), best };
    if (hit && !spoken.typed && words < CUT_SHORT) {
      finishGame({ game: GAME.id, skill: "fluency", level: 3, score: jumpScore(time, best), ms: time * 1000, xp: 5 + Math.min(20, time) });
      holdBadges();
      setJump(base);
    } else setJump({ ...base, ...answer(spoken, { game: GAME.id, title: text })! });
    setStep("done");
  };
  const go = (fresh: boolean) => { if (fresh) setTopic(next(topic)); setSec(0); setShort(null); setJump(null); setStep("talk"); };

  if (step === "intro") return (
    <GameIntro game={GAME} onStart={() => go(false)} startLabel="Take the run-up">
      <SandPit seconds={0} best={best} past={runs.slice(-6)} />
      <p className="muted center" style={{ margin: "8px auto 0" }}>{best ? `Fly past ${clock(best)} before the first "uh", "you know" or "kind of".` : "Your first jump sets the mark. When a filler wants to come out, breathe in."}</p>
    </GameIntro>
  );
  if (step === "talk") return (
    <div className={s.screen}>
      <TopicBubble coach="kooka" text={text} start={start} size={60}>{!air && <Button colour="plain" size="small" icon="shuffle" className={s.inBubble} onClick={() => setTopic(next(topic))}>Another topic</Button>}</TopicBubble>
      <SandPit seconds={sec} best={best} past={runs.slice(-6)} flying={air} mood={best && sec > best ? "wow" : "happy"} />
      <TalkBox onLive={live} onDone={done} startLabel="Tap, speak, and breathe instead of saying uh" />
      <TooShort show={Boolean(short)}>{short?.filler && <>I heard &ldquo;{short.filler}&rdquo; {short.after ? `after ${short.after} ${short.after === 1 ? "word" : "words"}` : "right at the start"}, and that ends a jump. Breathe in first. Know your first sentence, then start.</>}</TooShort>
    </div>
  );
  return <Landed jump={jump!} past={runs.slice(-7, -1)} topic={text} exitHref={exitHref} onNew={() => go(true)} onSame={() => go(false)} onDone={onDone} />;
}

function Landed({ jump: j, past, topic, exitHref, onNew, onSame, onDone }: { jump: Jump; past: number[]; topic: string; exitHref: string; onNew: () => void; onSame: () => void; onDone?: (score: number) => void }) {
  const typed = j.spoken.typed, record = !typed && j.time > j.best, pauses = j.report?.pauses ?? j.spoken.pauses;
  const title = typed ? (j.filler ? `"${j.filler}" slipped in` : "No fillers in your text") : j.filler ? `${clock(j.time)}, then "${j.filler}"` : record && j.best ? `New best: ${clock(j.time)}` : `${clock(j.time)}, and no filler heard`;
  const line = typed ? "Fillers hide when you type, so this run does not change your best time. Try one with your voice."
    : j.filler ? `${record && j.best ? "Still a new best. " : record ? "That is your first mark. " : ""}Next time, close your mouth and breathe in at that spot. Nobody notices a one-second pause.`
    : record ? "You stopped by choice, not because of a filler. That is control." : `Your best is ${clock(j.best)}. Keep going a little longer next time.`;
  const pit = !typed && <SandPit seconds={j.time} best={j.best} past={past} landed mood={record ? "wow" : "calm"} />;
  const slip = j.around && <Card className="stack-s"><h3>Where it slipped in</h3><p className={s.quote}>{j.around[0] && `${j.around[0]} `}<mark>{j.around[1]}</mark>{j.around[2] && ` ${j.around[2]}`}</p><p className="muted">Say this part again now, with a breath in place of the marked word.</p></Card>;
  const limits = !typed && <Notice colour="reef" icon="headphones">Browsers often leave &ldquo;um&rdquo; out of the text, so a clean result can hide a few. {pauses ? `I measured ${pauses} ${pauses === 1 ? "pause" : "pauses"} longer than a second. ` : ""}{j.spoken.audio?.size ? "Play your recording and listen for them." : "Ask a friend to listen for them once."}</Notice>;
  const more = <Button colour="quiet" wide onClick={onSame}>Same topic</Button>, share = { exitHref, more, onAgain: onNew, onContinue: onDone && (() => onDone(typed ? j.report!.overall / 100 : Math.min(1, j.time / 45))) };
  const mood = record && j.best ? "wow" : j.filler ? "thinking" : "happy", sound = record || !j.filler ? "win" : null;
  if (!j.report) return (
    <GameResult game={GAME} mood={mood} sound={sound} title={title} line={line} {...share}
      stats={[{ label: "Filler-free", value: clock(j.time), colour: "wattle" }, { label: "Words before it", value: j.words, colour: "lagoon" }]}
      below={limits}>
      <div className="stack">{pit}{slip}</div>
    </GameResult>
  );
  return (
    <TalkResult coach={GAME.coach} mood={mood} sound={sound} title={title} line={line} {...share} report={j.report} spoken={j.spoken} task={topic}
      facts={<Chip colour="lagoon">{j.words} words{j.filler && !typed ? " before it" : ""}</Chip>} below={limits}>
      {pit}{slip}
    </TalkResult>
  );
}
