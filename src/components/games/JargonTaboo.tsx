"use client";
/** Jargon Taboo: explain a tech, marketing or money term without the words everyone hides behind. */
import { useRef, useState } from "react";
import { CoachSays } from "@/components/art/CoachSays";
import { holdBadges } from "@/components/exercise/NewBadges";
import { Button, Card, Chip, Sheet } from "@/components/ui";
import { FixList } from "@/components/talk/parts";
import { Scorecard } from "@/components/talk/Scorecard";
import { TalkBox, type Spoken } from "@/components/talk/TalkBox";
import type { JargonEntry } from "@/content/schema";
import { gameById } from "@/engine/games";
import { shuffle } from "@/engine/random";
import { ratingOf, targetLevel } from "@/engine/rating";
import { buzz, playSound } from "@/lib/sfx";
import { useReady, useSettings, useStore } from "@/store/store";
import type { GameProps } from "./contract";
import { GameIntro, GameResult, GameTop } from "./GameFrame";
import { AskListener } from "./speaking/AskListener";
import { Loading, PackProblem, TooShort } from "./speaking/GameParts";
import { useAnswer, usePack, useScreenTop, type Answer } from "./speaking/hooks";
import { Dots, TabooCard, type DotState } from "./speaking/TabooCard";
import { TabooReveal } from "./speaking/TabooReveal";
import { bannedIn, explainPoints, judgeExplanation, shortTerm, withGrammar, type Judged } from "./speaking/tools";
import s from "./speaking/speaking.module.css";

const GAME = gameById("jargon-taboo")!, ROUNDS = 5, SECONDS = 45;
interface Round { entry: JargonEntry; judged: Judged; answer: Answer | null; text: string }

/** Five terms from different corners, at a fair level. New ones first, so the deck keeps moving. */
function deal(all: JargonEntry[], params: GameProps["params"], skip: string[] = []): JargonEntry[] {
  const st = useStore.getState(), cap = Math.min(5, Math.max(2, targetLevel(ratingOf(st.ratings, "simplify")) + 1));
  const done = new Set([...skip, ...st.talks.filter((t) => t.game === GAME.id).map((t) => t.title)]);
  const fits = all.filter((j) => (params.category ? j.category === params.category : j.level <= cap) && j.id !== params.id);
  const pool = shuffle(fits).sort((a, b) => Number(done.has(titleOf(a))) - Number(done.has(titleOf(b))));
  const first = all.filter((j) => j.id === params.id), out = [...first], used = new Map<string, number>();
  for (const j of pool) if (out.length < ROUNDS && (params.category || (used.get(j.category) ?? 0) < 2)) { out.push(j); used.set(j.category, (used.get(j.category) ?? 0) + 1); }
  return out;
}
const titleOf = (j: JargonEntry) => `Explain "${shortTerm(j.term)}"`;

export default function JargonTaboo(props: GameProps) {
  const ready = useReady(), { items, error, retry } = usePack("jargon");
  return <><GameTop title={GAME.title} exitHref={props.exitHref} />{error ? <PackProblem retry={retry} /> : !ready || !items ? <Loading /> : <Game all={items} {...props} />}</>;
}

function Game({ all, params, exitHref, onDone }: GameProps & { all: JargonEntry[] }) {
  const { timers, noMic } = useSettings(), finishGame = useStore((st) => st.finishGame), answer = useAnswer();
  const [cards, setCards] = useState(() => deal(all, params)), [i, setI] = useState(0), [rounds, setRounds] = useState<Round[]>([]);
  const [step, setStep] = useState<"intro" | "card" | "talk" | "round" | "end">("intro"), [short, setShort] = useState(false), [sheet, setSheet] = useState(false);
  const flag = useRef({ word: null as string | null, times: 0 }), started = useRef(0);
  const entry = cards[i]!, round = rounds.at(-1);
  useScreenTop(`${step}${i}`);

  const close = (r: Round) => { flag.current = { word: null, times: 0 }; setRounds((x) => [...x, r]); setStep("round"); playSound(r.judged.verdict === "banned" ? "wrong" : "right"); };
  const finish = (spoken: Spoken) => {
    const judged = judgeExplanation(spoken.text, entry);
    if (judged.banned) {
      buzz([40, 60, 40]);
      // A round cut short is not a full answer, so it does not count as a talk.
      finishGame({ game: GAME.id, skill: "simplify", level: entry.level, score: 0.2, ms: Math.min(60e3, performance.now() - started.current), xp: 3 });
      holdBadges();
      return close({ entry, judged, answer: null, text: spoken.text });
    }
    const a = answer(spoken, { game: GAME.id, title: titleOf(entry), keyPoints: explainPoints(entry), level: entry.level, skill: "simplify" });
    if (!a) { setShort(true); return; }
    close({ entry, judged: withGrammar(judged, a.report), answer: a, text: spoken.text });
  };
  const live = (said: string, seconds: number): void | "stop" => {
    const typing = seconds === 0, word = bannedIn(said, entry, true), f = flag.current;
    f.times = word && word === f.word ? f.times + 1 : 0; f.word = word;
    if (!word) return;
    if (typing) finish({ text: said, seconds: 5, typed: true });
    else if (f.times >= 2) return "stop"; // still there after half a second: the browser is sure
  };
  const go = () => { started.current = performance.now(); setShort(false); setStep("talk"); };
  const next = () => { if (i + 1 < cards.length) { setI(i + 1); setStep("card"); } else setStep("end"); };
  const again = () => { setCards(deal(all, { ...params, id: undefined }, cards.map(titleOf))); setI(0); setRounds([]); setStep("card"); };
  const dots: DotState[] = cards.map((_, k) => rounds[k]?.judged.verdict ?? (k === i && step !== "end" ? "now" : "next"));
  const bar = <div className="between"><Dots states={dots} /><Button colour="plain" size="small" onClick={() => setStep(rounds.length ? "end" : "intro")}>{rounds.length ? "Finish here" : "Stop"}</Button></div>;

  if (step === "intro") return (
    <GameIntro game={GAME} onStart={() => setStep("card")} startLabel="Deal five cards">
      <TabooCard entry={cards[0]!} compact />
      <p className="muted center" style={{ margin: "14px auto 0" }}>Never say the term or a crossed-out word. Everything else is allowed.</p>
    </GameIntro>
  );
  if (step === "card") return (
    <div className={s.screen}>
      {bar}
      <TabooCard entry={entry} last={i === cards.length - 1} />
      <CoachSays coach="wombat" size={66}><p>Start with one of these:</p><p className={s.starters}><span>&ldquo;It&rsquo;s a bit like…&rdquo;</span> <span>&ldquo;You use it when…&rdquo;</span> <span>&ldquo;It helps you to…&rdquo;</span></p></CoachSays>
      <div className={s.foot}><Button size="big" wide icon={noMic ? "pen" : "mic"} onClick={go}>{timers && !noMic ? `Explain it in ${SECONDS} seconds` : "Explain it"}</Button></div>
    </div>
  );
  if (step === "talk") return (
    <div className={s.screen}>
      {bar}
      <TabooCard entry={entry} compact last />
      <TalkBox key={i} autoStart maxSeconds={timers ? SECONDS : undefined} onLive={live} onDone={finish} />
      <TooShort show={short} />
      <div className={s.tail}><Button colour="plain" onClick={next}>Skip this card</Button></div>
    </div>
  );
  if (step === "round" && round) {
    const { judged: j } = round;
    return (
      <div className={s.screen}>
        {bar}
        <CoachSays coach="wombat" mood={j.verdict === "clear" ? "wow" : j.verdict === "banned" ? "oops" : "happy"} size={84}>
          <h2 role="status">{{ clear: "Clear as creek water", close: "Nearly there", thin: "Dig a little deeper", banned: `You said "${j.banned}"` }[j.verdict]}</h2>
          <p>{{ clear: "I heard the main idea, in your own words.", close: j.but === "sentences" ? "I heard good words, but not full sentences. Say who uses it and what it does for them." : j.but ? "The idea came through. Fix the lines below, and it is clear." : "The idea is in there. Add one picture from daily life and it will stick.", thin: j.words < 12 ? "That was short. Say what it does, then give one example." : "I did not hear the main idea. Compare your words with the meaning below.", banned: "That word ends the round. Read the meaning below, then see how you would go around it." }[j.verdict]}</p>
        </CoachSays>
        <Card className="stack-s">
          <h3>Your words</h3>
          <p>&ldquo;{round.text}&rdquo;</p>
          {j.hits.length > 0 && <div className="row-wrap"><span className="muted">Good meaning words:</span>{j.hits.slice(0, 6).map((h) => <Chip key={h} colour="gum" icon="check">{h}</Chip>)}</div>}
          {round.answer && round.answer.report.corrections.length > 0 && <div style={{ marginTop: 6 }}><h4 style={{ marginBottom: 8 }}>Fix these</h4><FixList slips={round.answer.report.corrections} first={2} /></div>}
          {j.verdict !== "banned" && <p className="muted small">I only compare your words with the meaning, so this is a rough guide. {round.answer && !round.answer.report.corrections.length ? "I found no common slips, but I can miss tense and article mistakes." : ""}</p>}
          {round.answer && <div><Button colour="plain" size="small" icon="chart" className={s.pull} onClick={() => setSheet(true)}>Open the full scorecard</Button></div>}
          {round.answer && <AskListener key={i} topic={round.entry.term} listener="a small business owner in Australia with no technical background" text={round.text} />}
        </Card>
        <TabooReveal entry={round.entry} />
        <div className={s.foot}><Button size="big" wide onClick={next}>{i + 1 < cards.length ? "Next card" : "See my result"}</Button></div>
        <Sheet open={sheet} onClose={() => setSheet(false)} label="Full scorecard">
          <div className="stack"><div className="between"><h2>{shortTerm(round.entry.term)}</h2><Button colour="quiet" size="small" onClick={() => setSheet(false)}>Close</Button></div>
            {round.answer && <Scorecard report={round.answer.report} spoken={round.answer.spoken} task={`Explain "${round.entry.term}" to a client in plain words.`} model={`${round.entry.plain} ${round.entry.analogy}`} />}</div>
        </Sheet>
      </div>
    );
  }
  const clear = rounds.filter((r) => r.judged.verdict === "clear").length, held = rounds.filter((r) => r.judged.verdict !== "banned").length;
  const score = rounds.length ? rounds.reduce((t, r) => t + r.judged.score, 0) / rounds.length : 0;
  return (
    <GameResult game={GAME} mood={score >= 0.7 ? "wow" : "happy"} sound={score >= 0.5 ? "win" : null}
      title={!rounds.length ? "No cards played this time" : `${held} of ${rounds.length} without a banned word`}
      line={!rounds.length ? "Take one card when you have a minute." : clear ? "Say one of the clear ones to somebody this week. If they nod, it works." : "Learn the pictures below. A good comparison does half the work."}
      stats={rounds.length ? [{ label: "Clear", value: clear, colour: "gum" }, { label: "Banned word", value: rounds.length - held, colour: "bottlebrush" }] : undefined}
      onAgain={again} onContinue={onDone && (() => onDone(score))} exitHref={exitHref}>
      {rounds.length > 0 && <Card>{rounds.map((r, k) => <div key={k} className={s.roundRow}><span className="grow"><strong>{shortTerm(r.entry.term)}</strong><br /><span className="muted">{r.entry.plain}</span></span><Chip colour={r.judged.verdict === "clear" ? "gum" : r.judged.verdict === "banned" ? "bottlebrush" : "wattle"}>{{ clear: "Clear", close: "Nearly", thin: "Too thin", banned: r.judged.banned! }[r.judged.verdict]}</Chip></div>)}</Card>}
    </GameResult>
  );
}
