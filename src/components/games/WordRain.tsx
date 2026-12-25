"use client";
/** Words fall like rain. Catch the ones that mean nearly the same as the target; let the rest go. */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Animal } from "@/components/art/Animal";
import { Bar, Bubble, Button, Icon, IconButton, Toggle } from "@/components/ui";
import { gameById } from "@/engine/games";
import { currentLearner } from "@/lib/useMakers";
import { useReady, useSettings, useStore } from "@/store/store";
import type { GameProps } from "./contract";
import { GameIntro, GameResult, GameTop } from "./GameFrame";
import { useCalmMotion, useKeys } from "./quick/hooks";
import { PackWait, WordList, WordRow } from "./quick/parts";
import { CALM_ROUNDS, LIVES, RAIN_SECONDS, rainRounds, rainScore, type RainRound, type RainTally } from "./quick/rain";
import { usePacks } from "./quick/usePacks";
import { useRain } from "./quick/useRain";
import s from "./quick/rain.module.css";

const GAME = gameById("word-rain")!;

export default function WordRain({ exitHref, onDone }: GameProps) {
  const ready = useReady(), { timers } = useSettings(), still = useCalmMotion(), { lib, error, retry } = usePacks(["words"]), finish = useStore((st) => st.finishGame);
  const [choice, setChoice] = useState<boolean | null>(null), calm = choice ?? (still || !timers);
  const [phase, setPhase] = useState<"intro" | "play" | "done">("intro"), [rounds, setRounds] = useState<RainRound[]>([]), [tally, setTally] = useState<RainTally | null>(null), [run, setRun] = useState(0);

  const start = () => { if (lib) { setRounds(rainRounds(lib.words, currentLearner(), Math.random)); setRun(run + 1); setPhase("play"); } };
  const end = (t: RainTally) => {
    finish({ game: GAME.id, skill: "words", level: 3, score: rainScore(t), ms: t.seconds * 1000, xp: Math.min(60, 14 + t.caught * 1.6 + (t.full ? 10 : 0)), tag: `game:${GAME.id}`, tagLabel: GAME.title });
    setTally(t); setPhase("done");
  };
  const score = tally ? rainScore(tally) : 0;
  // Words with a miss first; eight are enough to read.
  const slipped = (x: RainTally["words"][number]) => x.missed.length + x.wrong.length > 0, shown = (tally?.words ?? []).filter((x) => x.caught.length || slipped(x)).sort((a, b) => Number(slipped(b)) - Number(slipped(a))).slice(0, 8);
  return (
    <>
      {phase !== "play" && <GameTop title={GAME.title} exitHref={exitHref} />}
      {phase === "intro" && (!lib || !ready ? <PackWait error={error} retry={retry} /> :
        <GameIntro game={GAME} onStart={start} startLabel="Let it rain">
          <Toggle label="Calm mode" hint="Words appear in one place and fade. Nothing falls." on={calm} onChange={setChoice} />
          <p className="muted small">{timers ? `${RAIN_SECONDS} seconds.` : `${CALM_ROUNDS} target words, no clock.`} Three misses end the round.<span className={s.keysNote}> On a keyboard, press the number on the word.</span></p>
        </GameIntro>)}
      {phase === "play" && <Sky key={run} rounds={rounds} calm={calm} timers={timers} exitHref={exitHref} onEnd={end} />}
      {phase === "done" && tally && (
        <GameResult game={GAME} exitHref={exitHref} mood={tally.full ? "wow" : tally.caught >= 6 ? "happy" : "thinking"} sound={tally.full ? "win" : tally.caught >= 6 ? "win" : "lose"}
          title={tally.full ? (tally.slips ? "You stayed until the sun came out" : "Not one drop missed") : `${tally.caught} ${tally.caught === 1 ? "word" : "words"} caught`}
          line={tally.full ? `${tally.caught} words caught, ${tally.slips} ${tally.slips === 1 ? "miss" : "misses"}.` : "Three misses ended the round. Say the target word to yourself, then look for its twins."}
          stats={[{ label: "caught", value: tally.caught, colour: "gum" }, { label: "misses", value: tally.slips, colour: "bottlebrush" }, { label: "target words", value: tally.words.filter((x) => x.caught.length).length, colour: "jacaranda" }]}
          onAgain={start} onContinue={onDone ? () => onDone(score) : undefined}>
          <WordList title="Words from this round">{shown.map((x) => <WordRow key={x.entry.id} bad={slipped(x)} word={x.entry.word} also={[...x.caught, ...x.missed].join(", ")} meaning={<>{x.entry.meaning}.{x.missed.length > 0 && <> You missed: {x.missed.join(", ")}.</>}{x.wrong.length > 0 && <> Not close: {x.wrong.join(", ")}.</>}</>} hindi={x.entry.hindi} saveId={x.entry.id} />)}</WordList>
        </GameResult>)}
    </>
  );
}

function Sky({ rounds, calm, timers, exitHref, onEnd }: { rounds: RainRound[]; calm: boolean; timers: boolean; exitHref: string; onEnd: (t: RainTally) => void }) {
  const r = useRain({ rounds, calm, timers, onEnd }), { hindi } = useSettings(), target = rounds[r.round]!.target, rest = useRef<HTMLDivElement>(null);
  useKeys(true, (e) => {
    if (e.key === "p" || e.key === "P" || e.key === "Escape") { e.preventDefault(); r.pause(!r.paused); }
    else if (/^[1-9]$/.test(e.key) && !e.repeat) r.hitKey(Number(e.key));
  });
  useEffect(() => { if (r.paused) rest.current?.querySelector("button")?.focus(); }, [r.paused]);
  return (
    <div className={s.play}>
      <GameTop title={GAME.title} exitHref={exitHref}>
        <span className={s.lives} role="img" aria-label={`${r.lives} of ${LIVES} lives left`}>{Array.from({ length: LIVES }, (_, i) => <Icon key={i} name={i < r.lives ? "heart" : "x"} size={22} className={i < r.lives ? undefined : s.lost} />)}</span>
        <IconButton name={r.paused ? "play" : "pause"} label={r.paused ? "Keep going" : "Pause"} onClick={() => r.pause(!r.paused)} />
      </GameTop>
      {timers ? <Bar value={r.left} max={RAIN_SECONDS} colour={r.left <= 10 ? "bottlebrush" : "reef"} label="Time left" /> : <Bar value={r.round} max={CALM_ROUNDS} colour="reef" label="Target words done" />}
      <div className={s.target}>
        <Animal name="kangaroo" size={70} mood={r.note && !r.note.good ? "oops" : "happy"} />
        <Bubble><div key={target.id} className={s.targetWord} aria-live="assertive"><span className="muted">Catch words close to</span><strong>{target.word}</strong>{hindi && <span lang="hi" className="muted">{target.hindi}</span>}</div></Bubble>
      </div>
      <div ref={r.field} className={s.sky} data-calm={calm || undefined} role="group" aria-label="Falling words">
        <Clouds />
        {r.drops.map((d) => (
          <button key={d.id} ref={r.bind(d.id)} type="button" className={s.drop} data-state={d.state} disabled={d.state !== "live"} style={{ transform: `translate3d(${d.x}px, ${d.y}px, 0)`, visibility: r.paused ? "hidden" : undefined } as CSSProperties}
            onPointerDown={(e) => { if (!e.button) r.hit(d.id); }} onClick={() => r.hit(d.id)}>
            <span className={s.body}><kbd aria-hidden="true">{d.key || ""}</kbd>{d.text}{d.state !== "live" && d.state !== "gone" && <Icon name={d.state === "caught" ? "check" : "x"} size={18} />}</span>
          </button>))}
        {r.note && !r.paused && <p key={r.note.id} className={s.note} data-good={r.note.good || undefined}><span className={s.sign}><Icon name={r.note.good ? "check" : "x"} size={15} /></span><span>{r.note.text}</span></p>}
        <Ground />
        {r.paused && <div ref={rest} className={s.pause}><h2>Paused</h2><p>The words are hidden while you rest.</p><Button size="big" icon="play" onClick={() => r.pause(false)}>Keep going</Button></div>}
      </div>
      <p className="sr" aria-live="polite">{r.note?.text}</p>
    </div>
  );
}
const Clouds = () => <svg className={s.clouds} viewBox="0 0 390 40" preserveAspectRatio="none" aria-hidden="true"><path d="M-10-6h410v26c-8 14-30 16-40 4-9 20-41 21-52 3-12 16-40 14-48-2-13 24-52 24-64 1-10 15-35 15-44 0-13 19-46 18-56-3-9 13-32 14-41 0-12 17-46 15-54-3-5 3-9 3-11 1z" fill="var(--card)" /></svg>;
const Ground = () => <svg className={s.ground} viewBox="0 0 348 30" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30V12q8-1 12-10 3 9 9 9 5-3 7-8 3 8 10 9 9 1 14-6 3 7 10 7 8 0 11-11 4 11 12 11 9 0 13-7 3 7 11 7 8 1 12-9 4 9 12 9 8 0 12-6 4 6 12 6 9 0 12-11 4 11 13 11 8 0 12-8 4 8 12 8 8 0 11-6 4 6 12 6 9 0 13-10 4 10 12 10 9 0 13-7 4 7 12 7 8 0 12-9 4 9 12 9 9 0 12-6 4 6 12 6 8 0 12-9 3 9 10 10V30z" fill="var(--gum)" /></svg>;
