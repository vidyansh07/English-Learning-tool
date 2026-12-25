"use client";
import { useEffect, useMemo, useState } from "react";
import { Celebrate } from "@/components/art/Celebrate";
import { CoachSays } from "@/components/art/CoachSays";
import { personalise } from "@/components/games/client/logic";
import { NewBadges } from "@/components/exercise/NewBadges";
import { CoachNotes } from "@/components/talk/coach";
import { Scorecard, ScoreLines, ScoreRing } from "@/components/talk/Scorecard";
import { Bar, Button, Chip, Icon, LinkButton, SayButton, tone } from "@/components/ui";
import { playSound } from "@/lib/sfx";
import { useProfile, useStore } from "@/store/store";
import { BANDS, bandOf, oneFix, PARTS, strongestPart, type ExamScore, type Marked } from "./plan";
import { readyFacts } from "@/engine/facts/checks";
import { AiCheck } from "./AiCheck";
import type { Rechecked } from "./ai-check";
import { History } from "./History";
import s from "./exam.module.css";

export function ExamResult({ marked: quick, score: first, short, onAgain, exitHref }: { marked: Marked[]; score: ExamScore; short: boolean; onAgain: () => void; exitHref: string }) {
  const exams = useStore((st) => st.exams), [checked, setChecked] = useState<Rechecked | null>(null), ai = Boolean(checked);
  const { marked, score } = checked ?? { marked: quick, score: first }, band = bandOf(score.overall, ai), strong = strongestPart(score);
  // The advice changes only with the score, not while the learner reads.
  const fix = useMemo(() => oneFix(score, marked), [score, marked]), [best] = useState(() => (exams.length > 1 ? Math.max(...exams.slice(0, -1).map((e) => e.overall)) : null)), record = best !== null && score.overall > best;
  const next = BANDS[BANDS.indexOf(band) + 1], good = score.overall >= 70 || record;
  useEffect(() => playSound("win"), []);
  return (
    <div className="stack-l">
      {good && <Celebrate />}
      <section className={s.verdict} aria-live="polite">
        <ScoreRing value={score.overall} />
        <div className="stack-s"><h2 className={s.band}>{band.name}</h2><p>{band.line}</p><div className="row-wrap">{ai && <Chip colour="jacaranda" icon="sparkle">Checked by AI</Chip>}{score.written && <Chip icon="pen">Written version</Chip>}{record && <Chip colour="wattle" icon="star">Your best result</Chip>}</div></div>
        <div className={s.bands} aria-hidden="true">{BANDS.map((b, i) => <span key={b.name} style={{ flexGrow: (BANDS[i + 1]?.from ?? 100) - b.from }} className={b === band ? s.bandOn : undefined} />)}<b style={{ left: `${Math.min(98, Math.max(2, score.overall))}%` }} /></div>
        <p className="muted small">{next && !ai && next.from > 84 ? "" : next ? `${next.from - score.overall} more ${next.from - score.overall === 1 ? "point" : "points"} to "${next.name}".` : "This is the top band."} The score is an estimate from Kooka's own practice test, not an official exam result.</p>
      </section>
      <AiCheck marked={quick} before={first} short={short} after={checked} onDone={(r) => { setChecked(r); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
      <NewBadges key={ai ? "ai" : "quick"} />

      <section className="stack">
        <CoachSays coach="roo" mood="happy" size={96}><strong className={s.lead}>Strongest: {strong.title.toLowerCase()}</strong><p>{score.parts[strong.n - 1]} points. You can already trust this kind of answer on a real call.</p></CoachSays>
        <div className={s.fix}><p className={s.fixHead}><Icon name="target" />One thing to fix</p><h3>{fix.title}</h3><p>{fix.detail}</p><LinkButton href={fix.action.href}>{fix.action.label}</LinkButton></div>
      </section>

      <section className="stack"><h2>Your five skills</h2><ScoreLines scores={score.scores} typed={score.written} />{score.written && <p className="muted small">Fluency needs your voice, so a written test has four lines.</p>}</section>

      <section className="stack">
        <h2>Part by part</h2>
        <p className="muted">Open an answer to see your words, the points you covered and a strong version.</p>
        <ol className={s.review}>{PARTS.map((p) => <li key={p.n} style={tone(p.colour)}>
          <div className={s.reviewHead}><span className={s.number}>{p.n}</span><h3 className="grow">{p.title}</h3><strong className="num">{score.parts[p.n - 1]}</strong></div>
          <Bar value={score.parts[p.n - 1]!} max={100} colour={p.colour} label={`${p.title} score`} />
          {marked.filter((m) => m.task.part === p.n).map((m) => <Review key={m.task.id} m={m} />)}
        </li>)}</ol>
      </section>

      <History exams={exams} />
      <div className="stack-s"><Button size="big" wide icon="refresh" onClick={onAgain}>Take another test</Button><LinkButton href={exitHref} colour="quiet" wide>Done</LinkButton></div>
    </div>
  );
}

function Review({ m }: { m: Marked }) {
  const me = useProfile(), model = personalise(m.task.modelAnswer, readyFacts(me));
  const [open, setOpen] = useState(false), [audioUrl, setAudioUrl] = useState<string>();
  // The microphone cleans up its own link when the question closes, so make a new one from the recording.
  const audio = m.spoken?.audio;
  useEffect(() => { if (!open || !audio?.size) return; const url = URL.createObjectURL(audio); setAudioUrl(url); return () => URL.revokeObjectURL(url); }, [open, audio]);
  return (
    <div className={s.item}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}><span className="grow">{m.task.prompt}</span><span className={s.itemScore}>{m.spoken ? <><span className="num">{m.score}</span>{m.spoken.typed && <span className="small">written</span>}</> : <span className="small">no answer</span>}</span><Icon name="down" /></button>
      {open && <div className={s.opened}>{m.spoken ? <><Scorecard report={{ ...m.report, overall: m.score }} spoken={{ ...m.spoken, audioUrl }} task={m.task.prompt} keyPoints={m.task.keyPoints} model={model} checked={Boolean(m.coached)} />{m.coached && <CoachNotes out={m.coached} />}</> : <Missed m={m} model={model} />}</div>}
    </div>
  );
}
function Missed({ m, model }: { m: Marked; model: string }) {
  return <div className="stack-s"><p>You did not answer this one. These points were on the list: {m.task.keyPoints.map((k) => k.label.toLowerCase()).join("; ")}.</p><div className="between"><h4>A strong version</h4><SayButton text={model} slow /></div><p>{model}</p></div>;
}
