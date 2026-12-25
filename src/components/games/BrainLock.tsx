"use client";
/** Brain Lock: learn a script by heart while its words fade, in five rounds. */
import { useLessonResult } from "@/components/exercise/lesson";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { holdBadges } from "@/components/exercise/NewBadges";
import { useScoreTalk } from "@/components/talk/Scorecard";
import { Button, Empty, Segmented, Skeleton } from "@/components/ui";
import type { Blueprint, Stage } from "@/content/schema";
import { loadPack } from "@/content/load";
import { fillSlots } from "@/content/slots";
import { gameById } from "@/engine/games";
import { ratingOf, targetLevel } from "@/engine/rating";
import { useFacts } from "@/lib/useFacts";
import { snapshot, useData, useReady, useStore } from "@/store/store";
import type { GameProps } from "./contract";
import { GameIntro, GameTop } from "./GameFrame";
import { LockResult, SelfCheck, type Outcome } from "./memory/LockResult";
import m from "./memory/memory.module.css";
import { myTitle, Picker, spokenOnly } from "./memory/Picker";
import { Run, type RunEnd } from "./memory/Run";
import { inDaysText, lockState, lockTag, LOOKED } from "./memory/schedule";
import { buildScript } from "./memory/script";
import { usePracticeTime } from "./memory/usePracticeTime";

const GAME = gameById("brain-lock")!;
interface Choice { key: string; b: Blueprint; mine: boolean }

/** For a lesson: your own script for this moment, then one that is due, then one you have not tried at your level. */
function forStage(list: Blueprint[], stage: string): Choice | null {
  const s = snapshot(useStore.getState()), now = Date.now();
  const here = list.filter((b) => b.stage === stage);
  const own = here.find((b) => s.scripts[b.id]?.text.trim());
  if (own) return { key: `mine:${own.id}`, b: own, mine: true };
  const level = targetLevel(ratingOf(s.ratings, "structure")) + 1;
  const cost = (b: Blueprint) => { const st = lockState(s, b.id, b.title, now); return (st.due && st.times ? -100 : st.times ? 50 : 0) + Math.abs(b.level - level) * 4 + b.seconds / 10 + (b.id === "b-intro-thirty-seconds" ? -20 : 0); };
  const best = spokenOnly(here).sort((a, b) => cost(a) - cost(b))[0] ?? here[0];
  return best ? { key: best.id, b: best, mine: false } : null;
}

export default function BrainLock({ params, exitHref, onDone }: GameProps) {
  const ready = useReady(), base = usePathname();
  const [list, setList] = useState<Blueprint[] | null>(null), [failed, setFailed] = useState(false), [n, setN] = useState(0);
  useEffect(() => { let on = true; setFailed(false); loadPack("blueprints").then((l) => { if (on) setList(l); }, () => { if (on) setFailed(true); }); return () => { on = false; }; }, [n]);
  const { id, stage } = params;
  // Chosen once per address, so saving the result cannot swap the script on screen.
  const choice = useMemo((): Choice | null => {
    if (!list || !ready) return null;
    if (id) { const mine = id.startsWith("mine:"), b = list.find((x) => x.id === id.replace(/^mine:/, "")); return b ? { key: id, b, mine } : null; }
    return stage ? forStage(list, stage as Stage) : null;
  }, [list, ready, id, stage]);

  if (failed) return <><GameTop title={GAME.title} exitHref={exitHref} /><Empty title="The scripts did not load" action={<Button icon="refresh" onClick={() => setN(n + 1)}>Try again</Button>}>Check your internet, then try again. Scripts you opened before work offline.</Empty></>;
  if (!list || !ready) return <><GameTop title={GAME.title} exitHref={exitHref} /><div className="stack"><Skeleton h={110} /><Skeleton h={260} /></div></>;
  if (!choice) return <><GameTop title={GAME.title} exitHref={exitHref} /><Picker list={list} base={base} missing={Boolean(id)} /></>;
  return <Play key={choice.key} choice={choice} exitHref={exitHref} onDone={onDone} pickHref={onDone ? undefined : base} />;
}

function Play({ choice: { key, b, mine }, exitHref, onDone, pickHref }: { choice: Choice; exitHref: string; onDone?: (score: number) => void; pickHref?: string }) {
  const profile = useFacts(), data = useData(), score = useScoreTalk(), finishGame = useStore((s) => s.finishGame), addPractice = useStore((s) => s.addPractice), time = usePracticeTime(GAME.id);
  const title = mine ? myTitle(b) : b.title;
  const own = data.scripts[b.id]?.text.trim();
  const script = useMemo(() => buildScript((mine && own) || fillSlots(b.script, profile), b.powerWords.map((p) => fillSlots(p, profile))), [mine, own, b, profile]);
  const past = lockState(data, key, title, Date.now());
  const [phase, setPhase] = useState<"intro" | "run" | "self" | "end">("intro"), [from, setFrom] = useState(past.times ? "4" : "1"), [turn, setTurn] = useState(0);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const ms = useRef(0), told = useRef(false);
  useLessonResult(phase === "end" && outcome ? outcome.score : null);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [phase]);

  const end = ({ spoken, check, looked }: RunEnd) => {
    const report = score(spoken, { game: GAME.id, title: looked ? `${title}${LOOKED}` : title, keyPoints: b.keyPoints, targets: b.powerWords.map((p) => fillSlots(p, profile)), level: b.level });
    // The saved talk counts its own seconds, so only the rounds before it are added here.
    addPractice(GAME.id, Math.max(0, time.stop() - (report.words >= 5 ? report.seconds * 1000 : 0)));
    holdBadges();
    setOutcome({ spoken, check, report, looked, score: looked ? check.score * 0.8 : check.score });
    setPhase("end");
  };
  const self = (s: number) => {
    finishGame({ game: GAME.id, skill: "structure", level: b.level, score: s, ms: ms.current, xp: 12, tag: lockTag(key), tagLabel: title });
    holdBadges();
    setOutcome({ score: s });
    setPhase("end");
  };
  const finish = onDone && outcome ? () => { if (!told.current) { told.current = true; onDone(outcome.score); } } : undefined;

  return (
    <>
      <GameTop title={phase === "intro" ? GAME.title : title} exitHref={exitHref} leave={phase === "run" && time.turns > 0 ? "Your practice time is saved. The words stay in your head only when you reach the last round, so come back and finish it soon." : undefined} />
      {phase === "intro" && (
        <GameIntro game={GAME} startLabel={from === "1" ? "Start round 1" : from === "4" ? "Start with first letters" : "Say it from memory"} onStart={() => { time.start(); setTurn(turn + 1); setPhase("run"); }}>
          <div className={m.brief}>
            <div><h3>{title}</h3><p className="muted">{b.goal}</p></div>
            <p className={m.briefMeta}><span><strong className="num">{script.words.length}</strong> words</span><span><strong className="num">{b.seconds}</strong> seconds</span>{past.times > 0 && <span><strong className="num">{past.times}</strong> {past.times === 1 ? "day" : "days"} practised</span>}</p>
            {past.times > 0 && <p>{past.due ? "You are right on time: say it today, before it fades." : `Your next visit is ${inDaysText(past.inDays)}. An extra round today is fine too.`}</p>}
            {past.times > 0 && <Segmented label="Where to start" value={from} onChange={setFrom} options={[{ value: "1", label: "Round 1" }, { value: "4", label: "Letters" }, { value: "5", label: "Memory" }]} />}
          </div>
        </GameIntro>
      )}
      {phase === "run" && <Run key={turn} script={script} steps={b.steps.map((s) => s.label)} startRound={Number(from)} onTurn={time.turn} onEnd={end} onSelfCheck={() => { ms.current = time.stop(); setPhase("self"); }} />}
      {phase === "self" && <SelfCheck script={script} onPick={self} />}
      {phase === "end" && outcome && <LockResult game={GAME} script={script} title={title} task={b.prompt} keyPoints={b.keyPoints} outcome={outcome} visits={Math.max(1, past.times)} exitHref={exitHref} pickHref={pickHref} onAgain={() => { setOutcome(null); setPhase("intro"); }} onContinue={finish} />}
    </>
  );
}
