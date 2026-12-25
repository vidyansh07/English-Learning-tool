"use client";
/** The result of any speaking task: an honest score, the one thing to fix first, then the details. */
import type { ReactNode } from "react";
import type { KeyPoint, Skill } from "@/content/schema";
import { analyseTalk, type TalkReport } from "@/engine/speech";
import { NewBadges } from "@/components/exercise/NewBadges";
import { Button, Card, Chip, LinkButton, Notice, SayButton } from "@/components/ui";
import { useStore } from "@/store/store";
import { CoachNotes, useCoach } from "./coach";
import { Counts, FixList, Marked, Playback, Points, ScoreLines, ScoreRing } from "./parts";
import { LIMIT_LINE, noSentences, notClear, sampleFor, verdict, written } from "./reasons";
import type { Spoken } from "./TalkBox";
import s from "./talk.module.css";

export { ScoreLines, ScoreRing, verdict };

export interface TalkAbout {
  game: string; title: string; keyPoints?: KeyPoint[]; targets?: string[]; level?: number; skill?: Skill;
  /** Retelling: only the point's own words count, not general ones such as "a client" or "last week". */
  exact?: boolean;
  /** The most this talk can score with so many points covered. */
  limit?: (covered: number) => number;
}
/** Analyse a spoken answer and save it to the learner's progress. Call once per answer. */
export function useScoreTalk() {
  const finish = useStore((st) => st.finishTalk);
  return (spoken: Spoken, about: TalkAbout): TalkReport => {
    const report = reportFor(spoken, about);
    finish({ game: about.game, title: about.title, text: spoken.text, report, level: about.level, skill: about.skill });
    return report;
  };
}
export function reportFor(spoken: Pick<Spoken, "text" | "seconds" | "pauses" | "typed">, { keyPoints, targets, exact, limit }: Pick<TalkAbout, "keyPoints" | "targets" | "exact" | "limit">): TalkReport {
  // The general words are chosen by label, so a number in place of the label switches them off.
  const points = exact ? keyPoints?.map((k, i) => ({ ...k, label: String(i + 1) })) : keyPoints;
  const r = analyseTalk({ text: spoken.text, seconds: spoken.seconds, pauses: spoken.pauses, typed: spoken.typed, keyPoints: points, targets });
  const covered = r.covered.map((c, i) => ({ ...c, label: keyPoints![i]!.label })), next = covered.find((c) => !c.hit);
  const focus = exact && next && r.focus.title.startsWith("Add: ") ? { ...r.focus, title: `Add: ${next.label}` } : r.focus;
  return { ...r, covered, focus, overall: Math.min(r.overall, Math.round(limit?.(covered.filter((c) => c.hit).length) ?? 100)) };
}

export interface ScorecardProps {
  report: TalkReport; spoken: Spoken;
  /** What the learner was asked to do; helps the AI coach. */
  task: string;
  keyPoints?: KeyPoint[]; model?: string;
  /** The story that was retold: example lines come from it, but the learner should not read it as a model answer. */
  source?: string;
  /** An older talk that the AI coach has already scored. */
  checked?: boolean;
  /** See TalkAbout. */
  limit?: (covered: number) => number;
  /** The AI coach has answered: the new score and the points it found, for the words around the card. */
  onChecked?: (overall: number, covered: number) => void;
  /** Short facts from the game, beside the score. */
  facts?: ReactNode;
  /** Between the advice and the details: new badges, then the buttons. */
  badges?: ReactNode; actions?: ReactNode;
}
export function Scorecard({ report, spoken, task, keyPoints, model, source, checked, limit, onChecked, facts, badges, actions }: ScorecardProps) {
  const coach = useCoach({ report, spoken, task, keyPoints, limit, onChecked }), { done } = coach, typed = spoken.typed;
  const score = done?.overall ?? report.overall, scores = done?.scores ?? report.scores, covered = done?.covered ?? report.covered, by = Boolean(done) || Boolean(checked);
  // The first advice is often the first slip: do not print it twice.
  const lead = report.corrections[0], inLead = !done && lead && report.focus.title === `Fix "${lead.wrong}"`;
  const slips = done ? done.slips : inLead ? report.corrections.slice(1) : report.corrections, none = !done && !report.corrections.length;
  const point = keyPoints?.find((k) => report.focus.title === `Add: ${k.label}`), from = model ?? source, line = point && from ? sampleFor(from, point) : null, off = !by && (notClear(report) || (Boolean(keyPoints?.length) && covered.length > 0 && !covered.some((c) => c.hit)));
  const heading = done ? (slips.length ? "Fix these" : "Nothing to fix") : slips.length ? (inLead ? "Fix these too" : "Fix these") : inLead ? "Only one slip found" : checked ? "The AI coach has read this talk" : noSentences(report) ? "Grammar: not enough to check" : "No common slips found";
  return (
    <div className="stack" style={{ animation: "rise 0.35s" }}>
      <Card><div className={s.score} aria-live="polite">
        <ScoreRing value={score} />
        <div className={s.verdict}>
          <strong>{off ? "Not clear yet" : verdict(score, by)}</strong>
          <p className="muted small">{by ? "The coach read every sentence. Still an estimate, not a language test." : `An estimate from your words${typed ? "" : " and pace"}, not a language test.`}</p>
          {(by || facts) && <div className="row-wrap">{by && <Chip colour="jacaranda" icon="sparkle">Checked by the AI coach</Chip>}{facts}</div>}
        </div>
      </div></Card>
      {done ? <Notice icon="target"><strong>Next time</strong><br />{done.out.nextStep}</Notice>
        : <Notice colour={report.focus.tag === "talk:polish" ? "gum" : "wattle"} icon="bulb"><strong>{written(report.focus.title)}</strong><br />{report.focus.detail}{line && <> {model ? "For example" : "In the story"}: &ldquo;{line}&rdquo;</>}</Notice>}
      <Card className="stack-s">
        <h3>{heading}</h3>
        {slips.length > 0 && <FixList slips={slips} />}
        {!done && <p className={slips.length ? "muted small" : ""}>{checked ? "Its corrections are in your mistakes notebook. Ask again to see all of its notes." : none && noSentences(report) ? "Say three full sentences, and I can look for slips." : LIMIT_LINE}</p>}
        {!done && coach.ready && <div><Button colour="jacaranda" icon="sparkle" onClick={() => void coach.run()} disabled={coach.busy}>{coach.busy ? "Reading your answer…" : checked ? "Ask the AI coach again" : "Ask the AI coach"}</Button><p className="muted small" style={{ marginTop: 10 }}>It reads every sentence, corrects your score and writes a stronger version.</p><div aria-live="polite">{coach.error && <Notice colour="bottlebrush">{coach.error}</Notice>}</div></div>}
        {!done && !coach.ready && !coach.checking && <div><LinkButton href="/settings#ai" colour="plain" size="small" icon="sparkle" className={s.pull}>Connect the free AI coach</LinkButton></div>}
        {done && !slips.length && <p>The coach found no grammar mistakes in this answer.</p>}
      </Card>
      {done && <><CoachNotes out={done.out} /><NewBadges /></>}
      {badges}
      {actions && <div className="row-wrap">{actions}</div>}
      <Card className="stack"><h3>Your score, part by part</h3><ScoreLines scores={scores} typed={typed} report={by ? undefined : report} /></Card>
      {covered.length > 0 && <Card><Points covered={covered} keyPoints={keyPoints} text={from} intro={model ? "For example" : "In the story"} /></Card>}
      <Card className="stack">
        <div className="between"><h3>{typed ? "What you wrote" : "What you said"}</h3>{!typed && <span className="muted small num">{report.wpm} words a minute</span>}</div>
        {spoken.audio && <Playback audio={spoken.audio} />}
        <Marked text={spoken.text} report={report} slips={done ? done.slips : report.corrections} />
        <Counts report={report} typed={typed} />
      </Card>
      {report.tired.length > 0 && <Card className="stack-s"><h3>Swap these words</h3>{report.tired.slice(0, 4).map((t) => <p key={t.word} className={s.swap}><strong>{t.word}</strong><span className="muted">Try: {t.upgrades.join(", ")}</span></p>)}</Card>}
      {model && <Card className="stack-s"><div className="between"><h3>A strong version</h3><SayButton text={model} slow /></div><p className={s.text}>{model}</p></Card>}
    </div>
  );
}
