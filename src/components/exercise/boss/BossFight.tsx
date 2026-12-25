"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Animal, type Mood } from "@/components/art/Animal";
import { Bubble, Button, IconButton, Sheet } from "@/components/ui";
import type { Persona } from "@/content/schema";
import { PASS, type Exercise, type Result } from "@/engine/types";
import { buzz, playSound } from "@/lib/sfx";
import { stopSpeaking } from "@/lib/speech/tts";
import { xpFor } from "@/store/state";
import { useSettings, useStore } from "@/store/store";
import { ExerciseView, SKIPPED } from "../ExerciseView";
import { FeedbackPanel, spokenVerdict } from "../FeedbackPanel";
import { holdBadges, releaseBadges } from "../NewBadges";
import { Hearts, QuestionClock } from "../SessionTop";
import type { Told } from "../session";
import type { BossEnding } from "./BossEnd";
import { HEARTS, SECONDS, TRUST } from "./fight";
import { LINES } from "./lines";
import s from "./boss.module.css";

interface Fight { at: number; trust: number; hearts: number; combo: number; best: number; xp: number; told: Told | null; line: string; missed: Exercise[]; over: boolean }

export function BossFight({ client, title, questions, exitHref, onEnd }: { client: Persona; title: string; questions: Exercise[]; exitHref: string; onEnd: (e: BossEnding) => void }) {
  const router = useRouter(), save = useStore((st) => st.answer), { beginTrial, endTrial } = useStore.getState(), { timers } = useSettings(), lines = LINES[client.mood];
  const [f, setF] = useState<Fight>({ at: 0, trust: 0, hearts: HEARTS, combo: 0, best: 0, xp: 0, told: null, line: lines.open, missed: [], over: false });
  const [leaving, setLeaving] = useState(false), live = useRef(f), began = useRef(0);
  // Losing costs nothing and earns nothing. Any way out counts as losing: the X, the back button, a link, or a reload (the store sees to that one).
  useEffect(() => { began.current = Date.now(); beginTrial(); return () => { stopSpeaking(); releaseBadges(); if (!live.current.over) endTrial(false); }; }, [beginTrial, endTrial]);
  const goal = Math.min(TRUST, Math.max(1, questions.length - HEARTS)), ex = questions[f.at]!;
  const put = (next: Fight) => { live.current = next; setF(next); };
  const end = (x: Fight, won: boolean) => {
    if (x.over) return;
    put({ ...x, over: true });
    endTrial(won);
    const total = x.trust + x.missed.length;
    onEnd({ won, trust: x.trust, goal, hearts: x.hearts, score: total ? x.trust / total : 0, xp: x.xp, bestCombo: x.best, ms: Date.now() - began.current, missed: x.missed });
  };
  const answer = (result: Result, timedOut = false) => {
    const now = live.current;
    if (now.told || now.over) return;
    if (result.score === SKIPPED) { const at = now.at + 1; if (at < questions.length) put({ ...now, at }); else end(now, now.trust >= goal); return; }
    const right = result.score >= PASS, combo = right ? now.combo + 1 : 0, xp = xpFor(result.score, ex.level, combo);
    save(ex, result, { game: "boss", combo });
    holdBadges();
    playSound(right ? (combo % 5 === 0 ? "combo" : "right") : "wrong");
    buzz(right ? 14 : [30, 50, 30]);
    const pool = right ? lines.right : timedOut ? lines.late : lines.wrong, turn = right ? now.trust : now.missed.length;
    put({ ...now, combo, best: Math.max(now.best, combo), xp: now.xp + xp, trust: now.trust + (right ? 1 : 0), hearts: now.hearts - (right ? 0 : 1), told: { result, right, timedOut, xp }, line: pool[turn % pool.length]!, missed: right ? now.missed : [...now.missed, ex] });
  };
  const onward = () => {
    stopSpeaking();
    const now = live.current;
    if (!now.told) return;
    if (now.trust >= goal) end(now, true);
    else if (now.hearts <= 0 || now.at + 1 >= questions.length) end(now, false);
    else put({ ...now, at: now.at + 1, told: null });
  };
  const go = () => router.push(exitHref);
  const last = f.told && (f.trust >= goal || f.hearts <= 0);
  const face: Mood = !f.told ? "calm" : f.told.right ? (f.trust >= goal ? "wow" : "happy") : "thinking";
  if (f.over) return null;
  return (
    <>
      <h1 className="sr">{title}: meeting with {client.name}</h1>
      <div className={s.top}>
        <IconButton name="x" label="Leave" onClick={() => (f.trust + f.missed.length > 2 ? setLeaving(true) : go())} />
        <div className={s.trust} role="progressbar" aria-label="Trust" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={f.trust}><span className={`${s.trustLabel} num`}>Trust {f.trust} of {goal}</span><div className={s.trustRow}>{Array.from({ length: goal }, (_, i) => <span key={i} className={`${s.pip} ${i < f.trust ? s.pipOn : ""}`} />)}</div></div>
        <Hearts left={f.hearts} of={HEARTS} />
      </div>
      <div className={s.client}><Animal name={client.animal} mood={face} size={88} title={client.name} /><Bubble key={f.line + f.at} className={s.saying}>{f.line}</Bubble></div>
      {timers && <QuestionClock key={ex.id} seconds={SECONDS} running={!f.told && !leaving} onEnd={() => answer({ score: 0, ms: SECONDS * 1000 }, true)} />}
      <ExerciseView key={`v${ex.id}`} exercise={ex} locked={Boolean(f.told)} onResult={answer} frame="plain" />
      <p className="sr" role="status">{f.told ? `${client.name} says: ${f.line} ${spokenVerdict(ex, f.told)}` : ""}</p>
      {f.told && <FeedbackPanel key={`f${ex.id}`} ex={ex} told={f.told} combo={f.combo} onNext={onward} nextLabel={last ? "See how it ends" : "Next"} />}
      <Sheet open={leaving} onClose={() => setLeaving(false)} label="Leave the meeting?">
        <div className="stack"><h2>Leave the meeting?</h2><p>{client.name.split(" ")[0]} will start again from zero trust next time. Your answers are saved and your rating stays.</p><Button size="big" wide onClick={() => setLeaving(false)}>Keep going</Button><Button colour="quiet" wide onClick={go}>Leave</Button></div>
      </Sheet>
    </>
  );
}
