"use client";
/** Twenty cards, two sides. Drag, tap or use the arrow keys. A miss stays until you put it on its right side. */
import { useEffect, useRef, useState } from "react";
import { Bar, Icon } from "@/components/ui";
import { gameById } from "@/engine/games";
import { buzz, playSound } from "@/lib/sfx";
import { useReady, useStore } from "@/store/store";
import type { GameProps } from "./contract";
import { GameIntro, GameResult, GameTop } from "./GameFrame";
import { useCalmMotion, useKeys, useStopwatch } from "./quick/hooks";
import { Choices, PackWait, WordList, WordRow } from "./quick/parts";
import { answerLine, dealDeck, DECKS, deckReady, type Deck, type DeckId, type Side, type SortCard } from "./quick/swipe-decks";
import { SwipeCard } from "./quick/SwipeCard";
import { usePacks } from "./quick/usePacks";
import s from "./quick/swipe.module.css";

const GAME = gameById("swipe-sort")!;

export default function SwipeSort({ params, exitHref, onDone }: GameProps) {
  const ready = useReady(), { lib, error, retry } = usePacks(["aussie", "trends"]);
  const asked = DECKS.find((d) => d.id === params.deck);
  const [id, setId] = useState<DeckId>(asked?.id ?? "article"), [phase, setPhase] = useState<"intro" | "play" | "done">("intro");
  const [cards, setCards] = useState<SortCard[]>([]), [result, setResult] = useState<Outcome | null>(null), [round, setRound] = useState(0);
  const deck = DECKS.find((d) => d.id === id)!, finish = useStore((st) => st.finishGame), note = useStore((st) => st.addMistakes);

  const start = () => { if (lib) { setCards(dealDeck(id, lib, Math.random)); setRound((n) => n + 1); setPhase("play"); } };
  const end = (r: Outcome) => {
    const score = r.right / cards.length;
    finish({ game: GAME.id, skill: deck.skill, level: deck.level, score, ms: r.ms, xp: 16 + r.right * 1.5 + (score === 1 ? 10 : 0), tag: `game:${GAME.id}`, tagLabel: GAME.title });
    const slips = r.missed.flatMap((c) => (c.mistake ? [{ ...c.mistake, why: c.why, source: "exercise" as const }] : []));
    if (slips.length) note(slips);
    setResult(r); setPhase("done");
  };
  const score = result ? result.right / cards.length : 0;
  return (
    <>
      {phase !== "play" && <GameTop title={GAME.title} exitHref={exitHref} />}
      {phase === "intro" && (!lib || !ready ? <PackWait error={error} retry={retry} /> :
        <GameIntro game={GAME} onStart={start} startLabel="Start sorting" disabled={!deckReady(id, lib)}>
          <Choices label="Choose a deck" value={id} onChange={setId} options={DECKS.map((d) => { const on = deckReady(d.id, lib); return { value: d.id, title: d.title, line: on ? d.sample : "Not ready yet", disabled: !on }; })} />
        </GameIntro>)}
      {phase === "play" && <Round key={round} deck={deck} cards={cards} exitHref={exitHref} onEnd={end} />}
      {phase === "done" && result && (
        <GameResult game={GAME} exitHref={exitHref} mood={score >= 0.8 ? "wow" : score >= 0.5 ? "happy" : "thinking"} sound={score >= 0.5 ? "win" : null}
          title={score === 1 ? "Every card on its side" : score >= 0.8 ? "Quick and careful" : score >= 0.5 ? "Good start" : "This one needs another look"}
          line={result.missed.length ? `${result.right} of ${cards.length} right on the first try. Read the misses once, then play again.` : `All ${cards.length} right on the first try.`}
          stats={[{ label: "first try", value: `${result.right}/${cards.length}`, colour: "gum" }, { label: "best run", value: result.best, colour: "wattle" }, { label: "a card", value: `${(result.ms / cards.length / 1000).toFixed(1)}s`, colour: "lagoon" }]}
          onAgain={start} onContinue={onDone ? () => onDone(score) : undefined}>
          {result.missed.length > 0 && <WordList title="Look at these again">{result.missed.map((c) => <WordRow key={c.id} bad word={answerLine(deck, c)} say={deck.id === "money" ? c.why.match(/"(.+)"/)?.[1] : c.saveId ? c.text : undefined} meaning={c.why} saveId={c.saveId?.startsWith("au-") ? c.saveId : undefined} />)}</WordList>}
        </GameResult>)}
    </>
  );
}

interface Outcome { right: number; missed: SortCard[]; best: number; ms: number }
function Round({ deck, cards, exitHref, onEnd }: { deck: Deck; cards: SortCard[]; exitHref: string; onEnd: (r: Outcome) => void }) {
  const calm = useCalmMotion(), watch = useStopwatch(true);
  const [at, setAt] = useState(0), [leaving, setLeaving] = useState<{ card: SortCard; side: Side }[]>([]);
  const [fixing, setFixing] = useState(false), [shake, setShake] = useState(0), [run, setRun] = useState(0), [said, setSaid] = useState<{ ok: boolean; card: SortCard } | null>(null);
  const log = useRef<Outcome>({ right: 0, missed: [], best: 0, ms: 0 }), over = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(over.current), []);
  const card = cards[at];

  const sort = (side: Side) => {
    if (!card) return;
    if (side !== card.side) {
      if (fixing) return;
      playSound("wrong"); buzz(30);
      log.current.missed.push(card);
      setFixing(true); setRun(0); setShake((n) => n + 1); setSaid({ ok: false, card });
      return;
    }
    if (!fixing) { const n = run + 1; log.current.right++; log.current.best = Math.max(log.current.best, n); setRun(n); playSound(n % 5 === 0 ? "combo" : "right"); setSaid({ ok: true, card }); }
    else { playSound("tap"); setSaid(null); }
    setFixing(false); setLeaving((l) => [...l, { card, side }]); setAt(at + 1);
    if (at + 1 === cards.length) { log.current.ms = watch.ms(); over.current = setTimeout(() => onEnd(log.current), 900); }
  };
  useKeys(true, (e) => { const side = { ArrowLeft: "left", ArrowRight: "right" }[e.key] as Side | undefined; if (!side) return; e.preventDefault(); if (!e.repeat) sort(side); });

  const stack = [...leaving.map((l) => ({ card: l.card, depth: 0, exit: l.side as Side | undefined })), ...cards.slice(at, at + 3).map((c, i) => ({ card: c, depth: i, exit: undefined }))];
  return (
    <>
      <GameTop title={GAME.title} exitHref={exitHref}>{run >= 3 && <span className={s.run} key={run}><Icon name="flame" size={20} />{run}<span className="sr"> right in a row</span></span>}<span className={`${s.count} num`}>{Math.min(at + 1, cards.length)}<span> / {cards.length}</span></span></GameTop>
      <Bar value={at} max={cards.length} label="Cards sorted" />
      <h2 className={s.question}>{deck.question}</h2>
      <div className={s.stage} data-stage="">
        <span className={`${s.edge} ${s.edgeLeft}`} aria-hidden="true" /><span className={`${s.edge} ${s.edgeRight}`} aria-hidden="true" />
        {stack.map(({ card: c, depth, exit }) => (
          <SwipeCard key={c.id} depth={depth} exit={exit} shake={depth === 0 && !exit ? shake : 0} only={fixing && depth === 0 && !exit ? c.side : undefined} calm={calm} left={deck.left} right={deck.right} onThrow={sort} onGone={() => setLeaving((l) => l.filter((x) => x.card.id !== c.id))}>
            <Face deck={deck} card={c} solved={Boolean(exit) || (fixing && depth === 0)} explain={fixing && depth === 0 && !exit} />
          </SwipeCard>))}
      </div>
      <div className={s.say} role="status">
        {said?.ok && <p className={s.ok} key={said.card.id}><span className={s.okTick}><Icon name="check" size={16} /></span><span><span className="sr">Right. </span><strong>{answerLine(deck, said.card)}.</strong> {said.card.why}</span></p>}
        {said && !said.ok && <p className={s.fixLine}>Now put it on its side: <strong>{said.card.side === "left" ? "left" : "right"}</strong>.<span className="sr"> {answerLine(deck, said.card)}. {said.card.why}</span></p>}
        {!said && <p className="muted">{at === 0 ? <>Drag the card, or use the two buttons.<span className={s.keys}> The arrow keys work too.</span></> : ""}</p>}
        {card && !fixing && <span className="sr"> Next card: {card.text}</span>}
      </div>
      <div className={s.sides}>
        {(["left", "right"] as const).map((side) => <button key={side} type="button" className={`${s.side} ${side === "left" ? s.sideLeft : s.sideRight}`} disabled={!card || (fixing && card.side !== side)} data-call={(fixing && card?.side === side) || undefined} onClick={() => sort(side)}><Icon name={side === "left" ? "back" : "arrow"} size={22} /><span>{side === "left" ? deck.left : deck.right}</span></button>)}
      </div>
    </>
  );
}

function Face({ deck, card, solved, explain }: { deck: Deck; card: SortCard; solved: boolean; explain: boolean }) {
  const size = card.text.length > 24 ? s.long : card.text.length > 12 ? s.mid : s.short;
  const article = deck.id === "article", [art] = card.answer.split(" ");
  return (
    <div className={s.face}>
      <p className={`${s.text} ${size}`}>{article && <><span className={s.gap} data-on={solved || undefined}>{solved ? art : <span className="sr">a or an</span>}</span>{" "}</>}{card.text}</p>
      {card.sub && <p className={s.sub}>{card.sub}</p>}
      {explain && <p className={s.why}>{!article && deck.id !== "count" && <strong>{card.answer}. </strong>}{card.why}</p>}
    </div>
  );
}
