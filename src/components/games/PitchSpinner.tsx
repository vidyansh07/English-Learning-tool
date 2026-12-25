"use client";
/** Pitch Spinner: a client, a topic and a twist. Ten seconds to think, forty-five to speak. */
import { useRef, useState } from "react";
import { Animal } from "@/components/art/Animal";
import { CoachSays } from "@/components/art/CoachSays";
import { Bubble, Button, Card, Chip, Icon } from "@/components/ui";
import { TalkBox, type Spoken } from "@/components/talk/TalkBox";
import type { JargonEntry, Persona } from "@/content/schema";
import { gameById } from "@/engine/games";
import { pick } from "@/engine/random";
import { mentions, tokens } from "@/engine/text";
import { playSound } from "@/lib/sfx";
import { useReady, useSettings, useStore } from "@/store/store";
import type { GameProps } from "./contract";
import { GameIntro, GameTop } from "./GameFrame";
import { Loading, Mark, PackProblem, TooShort } from "./speaking/GameParts";
import { useAnswer, useCountdown, usePack, useReducedMotion, useScreenTop, type Answer } from "./speaking/hooks";
import { PITCH_TOPICS, TWISTS, type PitchTopic } from "./speaking/pitches";
import { Machine, type Spin } from "./speaking/Reels";
import { TalkResult } from "./speaking/TalkResult";
import r from "./speaking/reels.module.css";
import s from "./speaking/speaking.module.css";

const GAME = gameById("pitch-spinner")!, THINK = 10, SPEAK = 45;

export default function PitchSpinner(props: GameProps) {
  const ready = useReady(), people = usePack("personas"), jargon = usePack("jargon");
  return <><GameTop title={GAME.title} exitHref={props.exitHref} />{people.error || jargon.error ? <PackProblem retry={() => { people.retry(); jargon.retry(); }} /> : !ready || !people.items || !jargon.items ? <Loading /> : <Game people={people.items} jargon={jargon.items} {...props} />}</>;
}

function Game({ people, jargon, exitHref, onDone }: GameProps & { people: Persona[]; jargon: JargonEntry[] }) {
  const { timers } = useSettings(), answer = useAnswer(), reduced = useReducedMotion();
  const [step, setStep] = useState<"intro" | "spin" | "think" | "talk" | "done">("intro"), [spin, setSpin] = useState<Spin | null>(null), [landed, setLanded] = useState(false), [left, setLeft] = useState(2);
  const [said, setSaid] = useState<string[]>([]), [short, setShort] = useState(false), [result, setResult] = useState<(Answer & { twist: boolean }) | null>(null);
  const spins = useRef(0);
  useScreenTop(step);

  const pull = () => {
    const last = useStore.getState().talks.filter((t) => t.game === GAME.id).slice(-4).map((t) => t.title);
    const not = <T extends { id: string }>(xs: T[], old?: T) => xs.filter((x) => x.id !== old?.id);
    const topics = not(PITCH_TOPICS, spin?.topic), freshTopics = topics.filter((t) => !last.some((x) => x.startsWith(`${t.name},`)));
    setSpin({ id: ++spins.current, client: pick(not(people, spin?.client)), topic: pick(freshTopics.length ? freshTopics : topics), twist: pick(not(TWISTS, spin?.twist)) });
    setLanded(false); setLeft(left - 1); playSound("tick");
  };
  const live = (text: string) => { const t = tokens(text), hit = spin!.topic.points.filter((p) => p.cues.some((c) => mentions(t, c))).map((p) => p.label); if (hit.length !== said.length) { if (hit.length > said.length) playSound("right"); setSaid(hit); } };
  const done = (spoken: Spoken) => {
    const { client, topic, twist } = spin!;
    const a = answer(spoken, { game: GAME.id, title: `${topic.name}, for ${client.name}`, keyPoints: topic.points, level: Math.max(2, Math.min(5, client.difficulty)) });
    if (!a) { setShort(true); return; }
    setResult({ ...a, twist: twist.check(spoken.text, jargon) }); setStep("done");
  };
  const fresh = () => { setSpin(null); setLanded(false); setLeft(2); setResult(null); setSaid([]); setShort(false); setStep("spin"); };
  const speak = () => { setSaid([]); setShort(false); setStep("talk"); };

  if (step === "intro") return <GameIntro game={GAME} onStart={() => setStep("spin")} startLabel="Go to the machine" />;
  if (step === "spin") return (
    <div className={s.screen}>
      <Machine spin={spin} people={people} topics={PITCH_TOPICS} twists={TWISTS} still={reduced()} onDone={() => { setLanded(true); playSound("combo"); }}>
        {left > 0 ? <Button colour="wattle" size={spin ? undefined : "big"} icon="refresh" onClick={pull} disabled={Boolean(spin) && !landed}>{spin ? "Spin again, one left" : "Spin"}</Button> : <p style={{ fontWeight: 600 }}>{landed ? "No spins left. This is your client." : "Here we go"}</p>}
      </Machine>
      {!spin && <CoachSays coach="kooka" mood="happy" size={92}><p className={s.topic}>Press Spin. You pitch whatever comes up.</p><p className="muted" style={{ marginTop: 4 }}>If you do not like it, you get one more spin. Real clients give you none.</p></CoachSays>}
      <div aria-live="polite">{spin && landed && <div className="stack" style={{ animation: "rise 0.3s" }}>
        <TwistLine name={spin.twist.name} tip={spin.twist.tip} />
        <Card className={r.about}>
          <h2>{spin.topic.task}</h2>
          <p><strong>{first(spin.client)} wants:</strong> {spin.client.wants}</p>
          <p><strong>{first(spin.client)} worries about:</strong> {spin.client.worries}</p>
        </Card>
      </div>}</div>
      {spin && landed && <div className={s.foot}><Button size="big" wide icon="clock" onClick={() => setStep("think")}>{timers ? `Take ${THINK} seconds to think` : "Plan it"}</Button></div>}
    </div>
  );
  const { client, topic, twist } = spin!;
  if (step === "think") return <Think topic={topic} twist={twist} timers={timers} onGo={speak} />;
  if (step === "talk") return (
    <div className={s.screen}>
      <div className="row" style={{ alignItems: "flex-start", gap: 18 }}><Animal name={client.animal} mood={said.length >= 3 ? "happy" : "calm"} size={72} title={client.name} /><Bubble className="grow"><p className={s.topic}>{topic.task}</p><p className="muted" style={{ marginTop: 4 }}>{twist.name}. {twist.tip}</p></Bubble></div>
      <Plan points={topic.points.map((p) => p.label)} hit={said} small />
      <TalkBox autoStart maxSeconds={timers ? SPEAK : undefined} onLive={live} onDone={done} startLabel={`Tap and pitch to ${client.name}`} />
      <TooShort show={short} />
    </div>
  );
  const { report, spoken, twist: held } = result!, covered = report.covered.filter((c) => c.hit).length, all = topic.points.length;
  // The client can only follow what was said, however good the English was.
  const clear = report.overall >= 70 && covered >= all - 1, partly = report.overall >= 50 && covered >= all / 2;
  return (
    <TalkResult coach={GAME.coach} client={client} mood={clear ? "happy" : partly ? "thinking" : "oops"} sound={partly ? "win" : null}
      title={<>&ldquo;{clear ? "That makes sense for us. What happens next?" : partly ? "I think I follow. Can you tell me again what changes for me?" : "Sorry, I got lost. What would I be buying?"}&rdquo;</>} line={`${topic.name}, for ${client.name}`}
      report={report} spoken={spoken} keyPoints={topic.points} task={`${topic.task} The client is ${client.name}, ${client.role} at ${client.business}. Twist: ${twist.name}. ${twist.tip}`}
      facts={<Chip colour="reef">{covered}/{all} points</Chip>}
      onAgain={fresh} onContinue={onDone && (() => onDone(Math.min(1, (report.overall / 100) * 0.85 + (held ? 0.15 : 0))))} exitHref={exitHref}
      more={<Button colour="quiet" wide onClick={() => { setResult(null); speak(); }}>Same pitch</Button>}>
      <Mark ok={held}><strong>The twist: {twist.name}.</strong> {held ? "You did it." : `I did not hear it. ${twist.tip}`}</Mark>
    </TalkResult>
  );
}

const first = (p: Persona) => p.name.split(" ")[0]!;
const TwistLine = ({ name, tip }: { name: string; tip: string }) => <div className={r.twist}><Icon name="shuffle" size={26} /><p><strong>{name}</strong>{tip}</p></div>;

function Plan({ points, hit = [], small }: { points: string[]; hit?: string[]; small?: boolean }) {
  return <ol className={`${r.plan} ${small ? r.small : ""}`} aria-label="Points to cover">{points.map((p, i) => { const on = hit.includes(p); return <li key={p} data-hit={on}><span className={r.n}>{on ? <Icon name="check" size={17} /> : i + 1}</span><span>{p}{on && <span className="sr"> (covered)</span>}</span></li>; })}</ol>;
}

function Think({ topic, twist, timers, onGo }: { topic: PitchTopic; twist: { name: string; tip: string }; timers: boolean; onGo: () => void }) {
  const left = useCountdown(THINK, timers, onGo), len = 2 * Math.PI * 58;
  return (
    <div className={s.screen}>
      {timers ? <div className={r.think}><div className={r.ring} role="timer" aria-label="Seconds to think"><svg viewBox="0 0 132 132"><circle cx="66" cy="66" r="58" fill="none" stroke="var(--bg-2)" strokeWidth="12" /><circle cx="66" cy="66" r="58" fill="none" stroke="var(--wattle)" strokeWidth="12" strokeLinecap="round" strokeDasharray={`${(len * left) / THINK} ${len}`} /></svg><strong>{Math.ceil(left)}</strong></div><p className="muted">Pick one short sentence for each point.</p></div> : <h2>Plan one short sentence for each point</h2>}
      <Plan points={topic.points.map((p) => p.label)} />
      <TwistLine name={twist.name} tip={twist.tip} />
      <div className={s.foot}><Button size="big" wide icon="mic" onClick={onGo}>I&rsquo;m ready, start now</Button></div>
    </div>
  );
}
