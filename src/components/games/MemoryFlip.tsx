"use client";
/** Concentration with words: flip two cards, keep the pairs. */
import { useEffect, useRef, useState } from "react";
import { Animal, type Mood } from "@/components/art/Animal";
import { Bubble, SayButton, Segmented, Stars } from "@/components/ui";
import { gameById } from "@/engine/games";
import { ratingOf, targetLevel } from "@/engine/rating";
import { currentLearner } from "@/lib/useMakers";
import { buzz, playSound } from "@/lib/sfx";
import { stopSpeaking } from "@/lib/speech/tts";
import { useReady, useSettings, useStore } from "@/store/store";
import type { GameProps } from "./contract";
import { GameIntro, GameResult, GameTop } from "./GameFrame";
import { clock, useStopwatch } from "./quick/hooks";
import { deal, memoryPairs, memoryScore, memoryStars, parFor, type CardFace, type MemoryMode, type Pair } from "./quick/memory";
import { MemoryBoard } from "./quick/MemoryBoard";
import { Choices, PackWait, WordList, WordRow, type Choice } from "./quick/parts";
import { usePacks } from "./quick/usePacks";
import s from "./quick/memory.module.css";

const GAME = gameById("memory-flip")!;
const MODES: Choice<MemoryMode>[] = [
  { value: "twins", title: "Word and twin", line: "costly + expensive" },
  { value: "opposites", title: "Word and opposite", line: "vague + specific" },
  { value: "terms", title: "Term and plain meaning", line: "Roster + who works, when and where" },
  { value: "hindi", title: "Word and Hindi meaning", line: <>instant + <span lang="hi">तुरंत</span></> },
];
const isMode = (m?: string): m is MemoryMode => MODES.some((x) => x.value === m);

export default function MemoryFlip({ params, exitHref, onDone }: GameProps) {
  const ready = useReady(), { timers } = useSettings(), finish = useStore((st) => st.finishGame);
  const { lib, error, retry } = usePacks(["words", "jargon"]);
  const [mode, setMode] = useState<MemoryMode>(isMode(params.mode) ? params.mode : "twins"), [size, setSize] = useState<"6" | "8">("6");
  const [phase, setPhase] = useState<"intro" | "play" | "done">("intro");
  const [pairs, setPairs] = useState<Pair[]>([]), [cards, setCards] = useState<CardFace[]>([]);
  const [open, setOpen] = useState<number[]>([]), [found, setFound] = useState<Set<number>>(new Set()), [last, setLast] = useState<Pair | null>(null), [moves, setMoves] = useState(0);
  const watch = useStopwatch(phase === "play"), later = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(later.current), []);

  const start = () => {
    if (!lib) return;
    const list = memoryPairs(lib, mode, mode === "terms" ? 6 : (Number(size) as 6 | 8), currentLearner(), Math.random);
    clearTimeout(later.current);
    setPairs(list); setCards(deal(list, Math.random)); setOpen([]); setFound(new Set()); setLast(null); setMoves(0);
    watch.reset(); setPhase("play");
  };
  const flip = (i: number) => {
    const card = cards[i]!;
    if (found.has(card.pair) || (open.length === 1 && open[0] === i)) return;
    clearTimeout(later.current);
    const first = open.length === 1 ? open[0]! : null;
    playSound("tap");
    if (first === null) { setOpen([i]); return; } // also closes two cards that did not match
    const count = moves + 1;
    setMoves(count); setOpen([first, i]);
    if (cards[first]!.pair !== card.pair) { later.current = setTimeout(() => setOpen([]), mode === "terms" ? 2600 : 1300); return; }
    const all = new Set(found).add(card.pair);
    setFound(all); setOpen([]); setLast(pairs[card.pair]!);
    buzz();
    if (all.size < pairs.length) { playSound("right"); return; }
    const ms = watch.ms(), score = memoryScore(count, pairs.length), stars = memoryStars(score);
    finish({ game: GAME.id, skill: mode === "terms" ? "simplify" : "words", level: Math.max(2, Math.min(4, targetLevel(ratingOf(useStore.getState().ratings, "words")))), score, ms, xp: 16 + pairs.length * 2 + stars * 6, tag: `game:${GAME.id}`, tagLabel: GAME.title });
    playSound("combo");
    later.current = setTimeout(() => { stopSpeaking(); setPhase("done"); }, 1500);
  };

  const mismatch = open.length === 2;
  const score = memoryScore(moves, pairs.length || 6);
  return (
    <>
      <GameTop title={GAME.title} exitHref={exitHref}>{phase === "play" && <><span className={s.meter}>{moves} <span>{moves === 1 ? "move" : "moves"}</span></span>{timers && <span className={`${s.meter} num`} role="timer" aria-label="Time">{clock(watch.seconds)}</span>}</>}</GameTop>
      {phase === "intro" && (!lib || !ready ? <PackWait error={error} retry={retry} /> :
        <GameIntro game={GAME} onStart={start} startLabel="Deal the cards">
          <Choices label="What do you want to pair?" value={mode} options={MODES} onChange={setMode} />
          <div className={s.sizes}>{mode === "terms" ? <p className="muted small">Meanings need more room, so this board has 6 pairs.</p> : <Segmented label="Board size" value={size} onChange={setSize} options={[{ value: "6", label: "6 pairs" }, { value: "8", label: "8 pairs" }]} />}</div>
        </GameIntro>)}
      {phase === "play" && (
        <div className={s.play}>
          <MemoryBoard cards={cards} open={open} found={found} wrong={mismatch} long={mode === "terms"} hindi={mode === "hindi"} onFlip={flip} />
          <Coach mood={mismatch ? "thinking" : last ? "happy" : "calm"} last={last} mode={mode} text={mismatch ? "Not a pair. Remember where they are." : "Flip two cards. Look for the pair."} left={pairs.length - found.size} />
          <p className="sr" aria-live="polite">{open.map((i) => cards[i]!.text).join(" and ")}{mismatch ? ". Not a pair." : ""}</p>
        </div>)}
      {phase === "done" && (
        <GameResult game={GAME} exitHref={exitHref} title={score >= 1 ? "Sharp memory" : score >= 0.8 ? "Board cleared" : "Cleared, one card at a time"} mood={score >= 0.8 ? "wow" : "happy"}
          line={moves <= parFor(pairs.length) ? `${moves} moves. A focused player needs about ${parFor(pairs.length)}.` : `${moves} moves. Aim for ${parFor(pairs.length)}: say each word quietly as you flip it.`}
          stats={[{ label: "stars", value: <Stars n={memoryStars(score)} size={24} />, colour: "wattle" }, { label: "moves", value: moves, colour: "jacaranda" }, ...(timers ? [{ label: "time", value: clock(watch.seconds), colour: "lagoon" as const }] : [])]}
          onAgain={start} onContinue={onDone ? () => onDone(score) : undefined}>
          <WordList title="Pairs you found">{pairs.map((p) => <WordRow key={p.id} word={p.a} also={mode === "terms" || mode === "hindi" ? undefined : mode === "twins" ? `and ${p.b}` : `or its opposite, ${p.b}`} meaning={p.meaning} hindi={p.hindi} saveId={p.saveId} />)}</WordList>
        </GameResult>)}
    </>
  );
}

function Coach({ mood, last, mode, text, left }: { mood: Mood; last: Pair | null; mode: MemoryMode; text: string; left: number }) {
  const { hindi } = useSettings();
  return (
    <div className={s.says}>
      <Animal name="platypus" mood={mood} size={60} />
      <Bubble>
        {mood === "happy" && last ? <><p aria-live="polite"><Found pair={last} mode={mode} hindi={hindi} /></p><SayButton text={last.a} /></> : <p>{text} <span className="muted">{left} {left === 1 ? "pair" : "pairs"} left.</span></p>}
      </Bubble>
    </div>
  );
}
function Found({ pair: p, mode, hindi }: { pair: Pair; mode: MemoryMode; hindi: boolean }) {
  if (mode === "terms") return hindi ? <><strong>{p.a}</strong>: <span lang="hi">{p.hindi}</span></> : <><strong>{p.a}</strong>: that is the pair.</>;
  if (mode === "opposites") return <><strong>{p.a}, not {p.b}</strong>: {lowerFirst(p.note)}</>;
  if (mode === "twins") return <><strong>{p.a}, {p.b}</strong>: {lowerFirst(p.note)}</>;
  return <><strong>{p.a}</strong>: {lowerFirst(p.note)}</>;
}
const lowerFirst = (t: string) => (/^(I|[A-Z]{2,})\b/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
