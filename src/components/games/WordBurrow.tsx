"use client";
/** Six tries to dig up a business word. One word a day for everyone, and as many extra words as you like. */
import { useEffect, useRef, useState } from "react";
import { Animal, type Mood } from "@/components/art/Animal";
import { Bubble, Chip, Hindi, LinkButton, SaveButton, SayButton, Segmented } from "@/components/ui";
import type { WordEntry } from "@/content/schema";
import { dayOf } from "@/engine/days";
import { gameById } from "@/engine/games";
import { buzz, playSound } from "@/lib/sfx";
import { useReady, useSettings, useStore } from "@/store/store";
import type { GameProps } from "./contract";
import { GameIntro, GameResult, GameTop } from "./GameFrame";
import { burrowScore, dailyWord, freeWord, letterMarks, readDaily, TRIES, writeDaily, type DailyPlay } from "./quick/burrow";
import { BurrowBoard, BurrowKeys, MARK_TEXT } from "./quick/BurrowBoard";
import { useKeys, useStopwatch } from "./quick/hooks";
import { Choices, PackWait } from "./quick/parts";
import { usePacks } from "./quick/usePacks";
import s from "./quick/burrow.module.css";

const GAME = gameById("word-burrow")!;
const overWith = (g: string[], w: string) => g.at(-1) === w || g.length >= TRIES;

export default function WordBurrow({ params, exitHref, onDone }: GameProps) {
  const ready = useReady(), { lib, error, retry } = usePacks(["words"]), finish = useStore((st) => st.finishGame);
  const [kind, setKind] = useState<"daily" | "free">(params.mode === "free" || onDone ? "free" : "daily"), [length, setLength] = useState<"any" | "5" | "6" | "7">("any");
  const [phase, setPhase] = useState<"intro" | "play" | "done">("intro"), [entry, setEntry] = useState<WordEntry | null>(null), [guesses, setGuesses] = useState<string[]>([]), [daily, setDaily] = useState(false);
  const [today, setToday] = useState<DailyPlay | null>(null), seen = useRef<string[]>([]), watch = useStopwatch(phase === "play");
  useEffect(() => { if (phase === "intro") setToday(readDaily()); }, [phase]);
  const todayWord = lib ? dailyWord(lib.words, today?.day ?? dayOf(Date.now())) : null;
  const todayPlay = today && todayWord && today.id === todayWord.id ? today : null, todayOver = Boolean(todayPlay && overWith(todayPlay.guesses, todayWord!.word));

  const start = (as = kind) => {
    if (!lib || !todayWord) return;
    const isDaily = as === "daily", w = isDaily ? todayWord : freeWord(lib.words, length === "any" ? undefined : Number(length), [...seen.current, todayWord.id], Math.random);
    seen.current = [...seen.current, w.id].slice(-30);
    setDaily(isDaily); setEntry(w); setGuesses(isDaily ? (todayPlay?.guesses ?? []) : []);
    watch.reset(); setPhase(isDaily && todayOver ? "done" : "play");
  };
  const guess = (g: string) => {
    if (!entry) return;
    const next = [...guesses, g];
    setGuesses(next);
    if (daily) { const d = { day: dayOf(Date.now()), id: entry.id, guesses: next }; writeDaily(d); setToday(d); }
    if (!overWith(next, entry.word)) return;
    const won = g === entry.word;
    finish({ game: GAME.id, skill: "words", level: entry.level, score: burrowScore(next, entry.word), ms: watch.ms(), xp: won ? 30 + (TRIES - next.length) * 5 : 20, tag: `game:${GAME.id}`, tagLabel: GAME.title });
  };

  const won = entry ? guesses.at(-1) === entry.word : false, score = entry ? burrowScore(guesses, entry.word) : 0;
  return (
    <>
      <GameTop title={GAME.title} exitHref={exitHref}>{phase === "play" && <Chip colour="wattle" className={s.kind}>{daily ? "Word of the day" : "Free play"}</Chip>}</GameTop>
      {phase === "intro" && (!lib || !ready ? <PackWait error={error} retry={retry} /> :
        <GameIntro game={GAME} onStart={() => start()} startLabel={kind === "daily" && todayOver ? "See today's word" : kind === "daily" && todayPlay?.guesses.length ? "Keep digging" : "Start digging"}>
          <Choices label="Choose a word" value={kind} onChange={setKind} options={[
            { value: "daily", title: "Word of the day", line: todayOver ? (todayPlay!.guesses.at(-1) === todayWord!.word ? `Found in ${todayPlay!.guesses.length}. New word tomorrow.` : "Played. New word tomorrow.") : todayPlay?.guesses.length ? `${TRIES - todayPlay.guesses.length} tries left` : "The same word for everyone" },
            { value: "free", title: "Free play", line: "A new word each time" }]} />
          {kind === "free" ? <div className={s.lengths}><Segmented label="Word length" value={length} onChange={setLength} options={[{ value: "any", label: "Any length" }, { value: "5", label: "5" }, { value: "6", label: "6" }, { value: "7", label: "7" }]} /></div> :
            <ul className={s.legend}>{([["right", "S"], ["near", "O"], ["no", "Z"]] as const).map(([m, c]) => <li key={m}><span className={s.tile} data-mark={m} aria-hidden="true">{c}</span><span className="small">{MARK_TEXT[m]}</span></li>)}</ul>}
        </GameIntro>)}
      {phase === "play" && entry && <Dig key={entry.id} entry={entry} guesses={guesses} onGuess={guess} onOver={() => setPhase("done")} />}
      {phase === "done" && entry && (
        <GameResult game={GAME} exitHref={exitHref} mood={won ? "wow" : "thinking"} sound={won ? "win" : null}
          title={won ? (guesses.length <= 2 ? "Dug up fast" : `Found in ${guesses.length} tries`) : "It stayed underground this time"}
          line={won ? (daily ? "A new word of the day arrives tomorrow." : undefined) : "Learn it now and it will come faster next time."}
          onAgain={() => { setKind("free"); start("free"); }} onContinue={onDone ? () => onDone(score) : undefined}>
          <TheWord w={entry} />
        </GameResult>)}
    </>
  );
}

function Dig({ entry, guesses, onGuess, onOver }: { entry: WordEntry; guesses: string[]; onGuess: (g: string) => void; onOver: () => void }) {
  const { hindi } = useSettings(), n = entry.word.length;
  const [draft, setDraft] = useState(""), [note, setNote] = useState(""), [nudge, setNudge] = useState(0);
  /** Guesses whose tiles have finished turning; the keyboard and clues wait for them. */
  const [shown, setShown] = useState(guesses.length), timer = useRef<ReturnType<typeof setTimeout>>(undefined), over = overWith(guesses, entry.word), end = useRef(onOver);
  end.current = onOver;
  useEffect(() => () => clearTimeout(timer.current), []);

  const key = (k: string) => {
    if (over || shown < guesses.length) return;
    if (k === "Backspace") { setDraft(draft.slice(0, -1)); setNote(""); return; }
    if (k !== "Enter") { if (/^[a-z]$/.test(k) && draft.length < n) { setDraft(draft + k); setNote(""); playSound("tap"); } return; }
    const missing = n - draft.length;
    if (missing || guesses.includes(draft)) { setNote(missing ? `${missing === n ? `Type ${n} letters first.` : `${missing} more ${missing === 1 ? "letter" : "letters"}, then Enter.`}` : "You tried that one. Change a letter."); setNudge(nudge + 1); buzz(20); return; }
    const count = guesses.length + 1, last = draft === entry.word || count >= TRIES;
    onGuess(draft); setDraft(""); setNote("");
    timer.current = setTimeout(() => {
      setShown(count);
      if (draft === entry.word) playSound("right"); else if (!last) playSound("tick");
      if (last) timer.current = setTimeout(() => end.current(), draft === entry.word ? 1000 : 1400);
    }, 300 + n * 110);
  };
  useKeys(true, (e) => {
    const onButton = (e.target as HTMLElement | null)?.closest("button, a");
    if (e.key === "Enter" || e.key === " ") { if (!onButton && e.key === "Enter") { e.preventDefault(); key("Enter"); } return; }
    if (e.key === "Backspace") { e.preventDefault(); key("Backspace"); } else if (/^[a-z]$/i.test(e.key)) key(e.key.toLowerCase());
  });

  const won = over && shown === guesses.length && guesses.at(-1) === entry.word, left = TRIES - shown;
  const mood: Mood = won ? "wow" : note ? "oops" : shown >= 5 ? "thinking" : "calm";
  return (
    <div className={s.play}>
      <BurrowBoard word={entry.word} guesses={guesses} draft={draft} nudge={nudge} />
      <div className={s.help}>
        <Animal name="wombat" mood={mood} size={62} />
        <Bubble><div role="status">
          {won ? <p><strong>{entry.word}</strong>: that is it.</p> : note ? <p>{note}</p> : shown >= 3 ? <div className={s.clue} key={shown >= 5 ? "b" : "a"}><p><strong>Clue:</strong> {entry.meaning}.{shown >= 5 && (hindi ? <> <span lang="hi">{entry.hindi}</span></> : <> Close to &quot;{entry.synonyms[0]!.word}&quot;.</>)}</p></div> : <p>{shown === 0 ? `A business word with ${n} letters. Try any letters you like.` : `${left} tries left.`} <span className="muted">{shown < 3 ? `A clue comes after ${3 - shown} more ${3 - shown === 1 ? "try" : "tries"}.` : ""}</span></p>}
        </div></Bubble>
      </div>
      <BurrowKeys marks={letterMarks(guesses.slice(0, shown), entry.word)} onKey={key} off={over} />
    </div>
  );
}

function TheWord({ w }: { w: WordEntry }) {
  const ex = w.examples[0]!, [before, hit, after] = ex.text.split("**");
  return (
    <div className="stack">
      <section className={s.word} aria-label="The word">
        <div className={s.wordHead}><p>{w.word}</p><SayButton text={w.word} slow /><SaveButton id={w.id} what={w.word} /></div>
        <p>{w.meaning}. <Hindi>{w.hindi}</Hindi></p>
        <dl>
          <div><dt>Say it like this</dt><dd>{before}<mark>{hit}</mark>{after}</dd></div>
          <div><dt>Close words</dt><dd><ul className="stack-s">{w.synonyms.slice(0, 3).map((x) => <li key={x.word}><strong>{x.word}</strong>: {x.nuance}</li>)}</ul></dd></div>
        </dl>
      </section>
      <div className="center"><LinkButton href={`/words/${w.id}`} colour="plain" iconEnd="arrow">More about &quot;{w.word}&quot;</LinkButton></div>
    </div>
  );
}
