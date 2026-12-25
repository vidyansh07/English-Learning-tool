"use client";
/**
 * Runs a list of exercises from the first question to the summary.
 *
 * Saving: every first try is saved at once with useStore().answer, so leaving early loses nothing.
 * Second-chance answers are not saved. They come right after the learner has seen the answer, so they
 * would lift the rating for free and hide sticking points from the stuck radar.
 *
 * Skipping: a view may report score -1 ("cannot be answered now", see ExerciseView). That question is
 * dropped without being saved or counted, together with the same type of question later in this round.
 */
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Mood } from "@/components/art/Animal";
import { CoachSays } from "@/components/art/CoachSays";
import { Button, Empty, LinkButton, Sheet } from "@/components/ui";
import { coachFor } from "@/engine/coaches";
import { gameById } from "@/engine/games";
import { PASS, type Result } from "@/engine/types";
import { buzz, playSound } from "@/lib/sfx";
import { stopSpeaking } from "@/lib/speech/tts";
import { xpFor } from "@/store/state";
import { useSettings, useStore } from "@/store/store";
import type { SessionPlayerProps, SessionSummary } from "./contract";
import { ExerciseView, SKIPPED } from "./ExerciseView";
import { FeedbackPanel, spokenVerdict } from "./FeedbackPanel";
import { holdBadges, releaseBadges } from "./NewBadges";
import { Settle } from "./parts";
import { QuestionClock, SessionTop } from "./SessionTop";
import { Summary } from "./Summary";
import { answered, newRound, next, secondChance, skipped, summaryOf, type Round } from "./session";
import s from "./session.module.css";

const OUT = { speaking: "Fine. No more speaking questions in this round.", sound: "Fine. No more sound questions in this round." };

export function SessionPlayer({ game, title, exercises, clock, lives, retry = true, noCard, exitHref, onFinish, onAgain }: SessionPlayerProps) {
  const router = useRouter(), save = useStore((st) => st.answer), { timers } = useSettings();
  const [r, setR] = useState<Round>(() => newRound(exercises, lives));
  const [leaving, setLeaving] = useState(false), [end, setEnd] = useState<{ result: SessionSummary; own: ReactNode } | null>(null);
  const live = useRef(r), began = useRef(0), finished = useRef(false);
  useEffect(() => { began.current = Date.now(); return () => { stopSpeaking(); releaseBadges(); }; }, []);

  /** Every change goes through here, so a timer and a tap in the same moment cannot both count. */
  const go = (step: (now: Round) => Round) => {
    const now = step(live.current);
    if (now === live.current) return;
    live.current = now;
    if (now.phase === "done" && !finished.current) { finished.current = true; const result = summaryOf(now, Date.now() - began.current); setEnd({ result, own: onFinish?.(result) ?? null }); }
    setR(now);
  };
  const answer = (result: Result, timedOut = false) => {
    const now = live.current, ex = now.items[now.at];
    if (now.phase !== "ask" || !ex) return;
    if (result.score === SKIPPED) { go((x) => skipped(x, retry)); return; }
    const right = result.score >= PASS, combo = right ? now.combo + 1 : 0, first = now.round === 0;
    const xp = first ? xpFor(result.score, ex.level, combo) : 0;
    if (first) { save(ex, result, { game, combo, noCard }); holdBadges(); }
    playSound(!right ? "wrong" : first && combo > 0 && combo % 5 === 0 ? "combo" : "right");
    buzz(right ? 14 : [30, 50, 30]);
    go((x) => answered(x, result, xp, timedOut));
  };
  const onward = () => { stopSpeaking(); go((x) => next(x, retry)); };

  const ex = r.items[r.at], timed = Boolean(clock && timers && r.round === 0);
  // In a speed game a right answer moves on by itself; a miss waits, because the reason matters.
  const flows = timed && r.phase === "told" && r.told?.right && !leaving;
  useEffect(() => {
    if (!flows) return;
    const t = setTimeout(onward, 1100);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flows, r.at]);

  const leave = () => { if (r.total > 2 && r.phase !== "done") setLeaving(true); else router.push(exitHref); };
  const mood: Mood = r.phase !== "told" ? "calm" : !r.told?.right ? "oops" : r.combo >= 5 ? "wow" : "happy";
  const coach = gameById(game)?.coach ?? coachFor((ex ?? exercises[0])?.skill ?? "structure").id;

  if (!exercises.length) return <Empty title="No questions here yet" action={<LinkButton href={exitHref}>Go back</LinkButton>}>Try another topic or game.</Empty>;
  if (end) return <Settle>{end.own ?? <Summary result={end.result} coach={coach} game={game} lives={Boolean(lives)} exitHref={exitHref} onAgain={onAgain} />}</Settle>;
  const place = r.at + (r.phase === "told" ? 1 : 0);
  return (
    <div className={s.player}>
      <h1 className="sr">{title}</h1>
      <SessionTop onLeave={leave} done={r.phase === "between" ? 1 : place} total={r.phase === "between" ? 1 : r.items.length} label={r.round ? "Second chance progress" : "Progress"} count={lives ? `Question ${r.at + 1}` : undefined} combo={r.combo} hearts={r.hearts} lives={lives} extra={r.round > 0} />
      {r.phase === "between" ? (
        <Settle><div className={s.between}>
          <CoachSays coach={coach} mood="thinking" size={104}><h2>Second chance</h2><p style={{ marginTop: 6 }}>{r.again.length === 1 ? "One question comes" : `${r.again.length} questions come`} back. Getting {r.again.length === 1 ? "it" : "them"} right now helps you remember. Your score stays the same.</p></CoachSays>
          <div className={s.actions}><Button size="big" autoFocus onClick={() => go(secondChance)}>Try {r.again.length === 1 ? "it" : "them"} again</Button><Button colour="quiet" size="big" onClick={() => go((x) => ({ ...x, phase: "done" }))}>See my result</Button></div>
        </div></Settle>
      ) : ex && (
        <>
          {timed && <QuestionClock key={`${ex.id}c`} seconds={clock!} running={r.phase === "ask" && !leaving} onEnd={() => answer({ score: 0, ms: clock! * 1000 }, true)} />}
          {r.out && <p className={s.note} role="status">{OUT[r.out]}</p>}
          <div className={s.stage}><ExerciseView key={`${ex.id}:${r.round}`} exercise={ex} locked={r.phase === "told"} onResult={answer} mood={mood} /></div>
          <p className="sr" role="status">{r.told ? spokenVerdict(ex, r.told) : ""}</p>
          {r.told && <FeedbackPanel key={`${ex.id}:${r.round}f`} ex={ex} told={r.told} combo={r.round ? 0 : r.combo} onNext={onward} />}
        </>
      )}
      <Sheet open={leaving} onClose={() => setLeaving(false)} label="Leave this round?">
        <div className="stack"><h2>Leave this round?</h2><p>Your {r.total} answers are saved. Next time you start with new questions.</p><Button size="big" wide onClick={() => setLeaving(false)}>Keep going</Button><Button colour="quiet" wide onClick={() => router.push(exitHref)}>Leave</Button></div>
      </Sheet>
    </div>
  );
}
