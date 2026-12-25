"use client";
/** What stayed in your head, what fell out, and when to come back. */
import { Celebrate } from "@/components/art/Celebrate";
import { GameResult } from "@/components/games/GameFrame";
import { FixList } from "@/components/talk/parts";
import { Scorecard } from "@/components/talk/Scorecard";
import type { Spoken } from "@/components/talk/TalkBox";
import { Button, Card, Icon, LinkButton, Notice, SayButton } from "@/components/ui";
import type { KeyPoint } from "@/content/schema";
import type { Game } from "@/engine/games";
import type { TalkReport } from "@/engine/speech";
import { capital } from "@/engine/text";
import { Lines, sayText } from "./Lines";
import m from "./memory.module.css";
import { comingVisits } from "./schedule";
import { hardestLine, type Check, type Script } from "./script";

export interface Outcome { check?: Check; spoken?: Spoken; report?: TalkReport; looked?: boolean; /** 0–1. */ score: number }
const headline = (s: number) => (s >= 0.9 ? "Locked in" : s >= 0.7 ? "Nearly locked" : s >= 0.4 ? "Half of it is yours" : "First pass done");
const mood = (s: number) => (s >= 0.9 ? "wow" : s >= 0.4 ? "happy" : "thinking") as "wow" | "happy" | "thinking";

export function LockResult({ game, script, title, task, keyPoints, outcome, visits, exitHref, pickHref, onAgain, onContinue }: { game: Game; script: Script; title: string; task: string; keyPoints: KeyPoint[]; outcome: Outcome; /** Days practised, with today. */ visits: number; exitHref: string; pickHref?: string; onAgain: () => void; onContinue?: () => void }) {
  const { check, report, score, looked } = outcome, spoken = outcome.spoken;
  const coming = comingVisits(visits), typed = outcome.spoken?.typed;
  const hard = check && hardestLine(script.words, check.marks), small = check?.small.missed ?? [], slips = report && report.words >= 5 ? report.corrections : [];
  return (
    <GameResult game={game} mood={mood(score)} title={headline(score)} sound={score >= 0.4 ? "win" : null} exitHref={exitHref} onAgain={onAgain} onContinue={onContinue}
      line={check ? (looked ? "You looked at the script on the way, so try once without it tomorrow." : `You ${typed ? "typed" : "said"} ${check.hit} of ${check.total} words of "${title}" from memory.`) : "Checked by you, not by the app. Use the microphone next time to see each word."}
      stats={check && report ? [{ label: "words kept", value: `${Math.round(score * 100)}%`, colour: "gum" }, ...(check.small.total ? [{ label: "a, an, the", value: `${check.small.hit}/${check.small.total}`, colour: "wattle" as const }] : [])] : undefined}
      below={
        <div className="stack">
          <section className={m.visits} aria-label="When to come back">
            <h3>Come back {coming[0]}</h3>
            <p>Your brain keeps what it has to look for twice. {coming[0] === "tomorrow" ? "Say it once tomorrow, before you forget it." : `Your next visit is ${coming[0]}.`}</p>
            <ol className={m.road}>
              <li data-done=""><span><Icon name="check" size={18} /></span>Today</li>
              {coming.map((c) => <li key={c}><span><Icon name="lock" size={16} /></span>{capital(c)}</li>)}
            </ol>
          </section>
          {report && spoken && (report.words >= 5
            ? <details className={m.more}><summary>{typed ? "How it reads: the full scorecard" : "How it sounded: the full scorecard"}</summary><Scorecard report={report} spoken={spoken} task={task} keyPoints={keyPoints} model={script.text} /></details>
            : <Notice>Only a few words were heard, so this turn is not in your talk history.</Notice>)}
          {pickHref && <LinkButton href={pickHref} colour="plain" icon="shuffle">Choose another script</LinkButton>}
        </div>}>
      <div className="stack">
        {score >= 0.9 && <Celebrate />}
        {hard && <Notice icon="target"><span className="between"><strong>Practise this line first</strong><SayButton text={sayText(hard)} slow /></span>{sayText(hard)}</Notice>}
        {!hard && small.length > 0 && <Notice icon="target"><strong>{typed ? "Small words to add" : "Small words I did not hear"}</strong><br />{small.slice(0, 4).join(", ")}. {typed ? "Clients notice them." : "Phones often drop them, so say them clearly."}</Notice>}
        {check && <section className={m.keptBox}><h3>Your script, word by word</h3><Lines words={script.words} look={() => "show"} marks={check.marks} /><p className={m.legend}><span className={m.ok}>{typed ? "right" : "heard"}</span><span className={m.close}>{typed ? "almost right" : "sounded different"}</span><span className={m.missed}>{typed ? "missing" : "not heard"}</span></p></section>}
        {slips.length > 0 && <Card><h3 style={{ marginBottom: 10 }}>Fix these</h3><FixList slips={slips} first={2} /></Card>}
      </div>
    </GameResult>
  );
}

/** No microphone in the last round: the learner compares and decides. */
export function SelfCheck({ script, onPick }: { script: Script; onPick: (score: number) => void }) {
  return (
    <>
      <header className={m.head}><h2>How much did you keep?</h2><p className="muted">Compare it with the script, then be honest with yourself.</p></header>
      <div className={m.speech}><Lines words={script.words} look={() => "show"} /></div>
      <div className={m.dock}><div className={m.selfRow}><Button size="big" colour="gum" onClick={() => onPick(0.9)}>Nearly all</Button><Button size="big" colour="wattle" onClick={() => onPick(0.65)}>About half</Button><Button size="big" colour="quiet" onClick={() => onPick(0.3)}>Not yet</Button></div></div>
    </>
  );
}
