"use client";
/** Boss client: a lesson boss (?lesson), a rank challenge (?rank) or a free round. */
import { useEffect, useMemo, useState } from "react";
import { BossEnd, type BossEnding } from "@/components/exercise/boss/BossEnd";
import { BossFight } from "@/components/exercise/boss/BossFight";
import { RankClosed } from "@/components/exercise/boss/RankClosed";
import { bossQuestions, HEARTS, SECONDS, TRUST } from "@/components/exercise/boss/fight";
import { chooseClient } from "@/components/exercise/boss/lines";
import { useLessonSave } from "@/components/exercise/lesson";
import { holdBadges } from "@/components/exercise/NewBadges";
import { Loading, LoadProblem, useRounds } from "@/components/exercise/round";
import { Animal } from "@/components/art/Animal";
import { Button, Card, Chip } from "@/components/ui";
import { loadPack } from "@/content/load";
import type { Persona } from "@/content/schema";
import { lessonById } from "@/engine/curriculum";
import { overall, RANKS } from "@/engine/rating";
import { useMakers } from "@/lib/useMakers";
import { useSettings, useStore } from "@/store/store";
import s from "@/components/exercise/boss/boss.module.css";
import type { GameProps } from "./contract";
import { GameTop } from "./GameFrame";

export default function Boss({ params, exitHref, onDone }: GameProps) {
  const lesson = params.lesson ? lessonById(params.lesson) : undefined;
  const asked = Number(params.rank), rank = !lesson && RANKS[asked] && asked > 0 ? asked : undefined;
  // Checked once: ratings and rank move during the round and must not close the door behind the learner.
  const [open] = useState(() => { const st = useStore.getState(); return !rank || (rank === st.rank + 1 && overall(st.ratings) >= RANKS[rank]!.min); });
  if (!open) return <RankClosed rank={rank!} exitHref={exitHref} />;
  return <Meeting lesson={lesson} rank={rank} exitHref={exitHref} onDone={onDone} />;
}

function Meeting({ lesson, rank, exitHref, onDone }: { lesson: ReturnType<typeof lessonById>; rank?: number; exitHref: string; onDone?: (score: number) => void }) {
  const { makers, error, retry } = useMakers(), { timers } = useSettings(), win = useStore((st) => st.winBoss), saveLesson = useLessonSave();
  const [people, setPeople] = useState<Persona[] | null>(null), [lost, setLost] = useState(false), [ask, setAsk] = useState(0);
  const [phase, setPhase] = useState<"meet" | "talk" | "end">("meet"), [ending, setEnding] = useState<BossEnding | null>(null);
  const { n, round, again } = useRounds(makers, (m) => bossQuestions(m, lesson?.filter));
  useEffect(() => {
    let on = true;
    setLost(false);
    loadPack("personas").then((p) => { if (on) setPeople(p); }, () => { if (on) setLost(true); });
    return () => { on = false; };
  }, [ask]);
  const client = useMemo(() => (people ? chooseClient(people, { unit: lesson?.unit.id, rank, beaten: useStore.getState().bosses }) : undefined), [people, lesson, rank]);
  const title = rank ? `${RANKS[rank]!.name} challenge` : (lesson?.title ?? "Boss client");

  if (error || lost) return <LoadProblem title={title} exitHref={exitHref} retry={() => { retry(); setAsk((x) => x + 1); }} />;
  if (!client || !round) return <Loading title={title} exitHref={exitHref} />;

  const start = () => setPhase("talk");
  const finish = (e: BossEnding) => {
    if (e.won) { win(rank ? `rank-${rank}` : (lesson?.id ?? `client-${client.id}`), rank); saveLesson?.(e.score); holdBadges(); }
    setEnding(e); setPhase("end");
  };
  if (phase === "talk") return <BossFight key={n} client={client} title={title} questions={round} exitHref={exitHref} onEnd={finish} />;
  if (phase === "end" && ending) return <BossEnd client={client} ending={ending} rank={rank} exitHref={exitHref} onAgain={() => { again(); start(); }} onContinue={onDone && ending.won ? () => onDone(ending.score) : undefined} canRepeat={!onDone && !(rank && ending.won)} />;
  return (
    <>
      <GameTop title={title} exitHref={exitHref} />
      <div className={s.meet}>
        <div className={s.stage}><Animal name={client.animal} mood="calm" size={136} /><div className={s.desk} /></div>
        <div className={s.who}><h2>{client.name}</h2><p className="muted">{client.role}, {client.business}</p></div>
        <Card><dl className={s.facts}><div><dt>Wants</dt><dd>{client.wants}</dd></div><div><dt>Worries</dt><dd>{client.worries}</dd></div></dl></Card>
        <div className={s.rules}><Chip colour="gum" icon="check">{TRUST} right answers win</Chip><Chip colour="bottlebrush" icon="heart">{HEARTS} hearts</Chip>{timers && <Chip colour="wattle" icon="clock">{SECONDS} seconds each</Chip>}</div>
        <div className={s.go}><p className="center muted small">Losing costs nothing. Your rating and rank stay.</p><Button size="big" wide onClick={start}>Start the meeting</Button></div>
      </div>
    </>
  );
}
