"use client";
/** Shared start, top bar and end screens, so every custom game opens and closes the same way. */
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { Animal, type Mood } from "@/components/art/Animal";
import { coachAnimal } from "@/components/art/CoachSays";
import { holdBadges, NewBadges } from "@/components/exercise/NewBadges";
import { Button, Chip, IconButton, LinkButton, Sheet, tone, type Colour } from "@/components/ui";
import { COACHES } from "@/engine/coaches";
import type { Game } from "@/engine/games";
import { playSound } from "@/lib/sfx";
import { stopSpeaking } from "@/lib/speech/tts";
import s from "./games.module.css";

export function GameTop({ title, exitHref, leave, children }: { title: string; exitHref: string; /** Ask before leaving, and say what happens to the work so far. */ leave?: string; /** Score, timer or lives, on the right. */ children?: ReactNode }) {
  const router = useRouter(), [asking, setAsking] = useState(false), out = () => router.push(exitHref);
  useEffect(() => stopSpeaking, []);
  return (
    <div className={s.top}>
      <IconButton name="x" label="Leave" onClick={() => (leave ? setAsking(true) : out())} /><h1 className={s.title}>{title}</h1>{children}
      <Sheet open={asking} onClose={() => setAsking(false)} label="Leave this round?">
        <div className="stack"><h2>Leave this round?</h2><p>{leave}</p><Button size="big" wide onClick={() => setAsking(false)}>Keep going</Button><Button colour="quiet" wide onClick={out}>Leave</Button></div>
      </Sheet>
    </div>
  );
}
export function GameIntro({ game, onStart, startLabel = "Start", disabled, children }: { game: Game; onStart: () => void; startLabel?: string; disabled?: boolean; /** Options such as topic or mode. */ children?: ReactNode }) {
  const coach = COACHES[game.coach];
  return (
    <div className={s.intro}>
      <Animal name={coachAnimal(game.coach)} mood="happy" size={148} title={coach.name} />
      <h2>{game.blurb}</h2>
      <p className="muted">{game.how}</p>
      <div className="row-wrap" style={{ justifyContent: "center" }}><Chip icon="clock">About {game.minutes} min</Chip>{game.mic && <Chip icon="mic">Uses your voice</Chip>}{game.audio && <Chip icon="volume">Sound on</Chip>}</div>
      {children && <div className={s.body}>{children}</div>}
      <div className={s.actions}><Button size="big" wide onClick={onStart} disabled={disabled}>{startLabel}</Button></div>
    </div>
  );
}
/** The way on after a result: Continue inside a lesson, otherwise Play again and Done. */
export function ResultButtons({ exitHref, onAgain, onContinue, children }: { exitHref: string; onAgain?: () => void; /** Inside a lesson: replaces "Play again". */ onContinue?: () => void; /** One more choice, beside Done. */ children?: ReactNode }) {
  const done = !onContinue && <LinkButton href={exitHref} colour="quiet" wide>Done</LinkButton>;
  return <div className={s.actions}>{onContinue ? <Button size="big" wide onClick={onContinue}>Continue</Button> : onAgain && <Button size="big" wide icon="refresh" onClick={onAgain}>Play again</Button>}{children && !onContinue ? <div className={s.pair}>{children}{done}</div> : children ?? done}</div>;
}
export interface ResultStat { label: string; value: ReactNode; colour?: Colour }
export interface GameResultProps { game: Game; title: string; line?: string; mood?: Mood; stats?: ResultStat[]; onAgain?: () => void; onContinue?: () => void; exitHref: string; sound?: "win" | "lose" | null; /** One more button, beside Done. */ more?: ReactNode; /** Between the numbers and the buttons. */ children?: ReactNode; /** After the buttons: examples and extras. */ below?: ReactNode }
export function GameResult({ game, title, line, mood = "happy", stats, onAgain, onContinue, exitHref, sound = "win", more, children, below }: GameResultProps) {
  useEffect(() => { if (sound) playSound(sound); }, [sound]);
  // Before the screen is painted, so a new badge appears in the result and not on top of it.
  useLayoutEffect(holdBadges, []);
  return (
    <div className={s.result}>
      <Animal name={coachAnimal(game.coach)} mood={mood} size={132} title={COACHES[game.coach].name} />
      <h2>{title}</h2>
      {line && <p className="muted">{line}</p>}
      {stats && <div className={s.stats}>{stats.map((x) => <div key={x.label} className={s.stat} style={x.colour && tone(x.colour)}><strong>{x.value}</strong>{x.label}</div>)}</div>}
      {children && <div className={s.body}>{children}</div>}
      <div className={`${s.body} ${s.won}`}><NewBadges /></div>
      <ResultButtons exitHref={exitHref} onAgain={onAgain} onContinue={onContinue}>{more}</ResultButtons>
      {below && <div className={s.body}>{below}</div>}
    </div>
  );
}
