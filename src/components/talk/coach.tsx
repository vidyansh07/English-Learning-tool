"use client";
/** The AI coach reads one answer: it corrects each sentence, and its scores replace the quick estimate. */
import { useEffect, useRef, useState } from "react";
import type { KeyPoint } from "@/content/schema";
import type { TalkReport, TalkScores } from "@/engine/speech";
import { holdBadges } from "@/components/exercise/NewBadges";
import { Card, Icon, Notice, SayButton } from "@/components/ui";
import { AiProblem, askAi, useAi } from "@/lib/ai";
import type { TaskAnswer } from "@/lib/ai-types";
import { useStore } from "@/store/store";
import type { Spoken } from "./TalkBox";
import s from "./talk.module.css";

export interface Slip { index: number; wrong: string; right: string; why: string }
export interface Checked { out: TaskAnswer<"coach">; scores: TalkScores; overall: number; covered: TalkReport["covered"]; slips: Slip[] }
const clean = (n: number) => Math.round(Math.min(100, Math.max(0, n)));

export interface CoachAsk { report: TalkReport; spoken: Spoken; task: string; keyPoints?: KeyPoint[]; /** The most this answer can score with so many points covered. */ limit?: (covered: number) => number; onChecked?: (overall: number, covered: number) => void }
export function useCoach({ report, spoken, task, keyPoints, limit, onChecked }: CoachAsk) {
  const ai = useAi(), addMistakes = useStore((st) => st.addMistakes), regrade = useStore((st) => st.regradeTalk);
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [done, setDone] = useState<Checked | null>(null), stop = useRef<AbortController | null>(null);
  useEffect(() => () => stop.current?.abort(), []);

  const run = async () => {
    if (busy) return;
    const mine = (stop.current = new AbortController());
    setBusy(true); setError("");
    try {
      const out = await askAi("coach", { text: spoken.text.slice(0, 4000), task: task.slice(0, 500), typed: spoken.typed, keyPoints: keyPoints?.map((k) => k.label.slice(0, 100)) }, mine.signal);
      if (mine.signal.aborted) return;
      const four = { clarity: clean(out.scores.clarity), words: clean(out.scores.words), grammar: clean(out.scores.grammar), structure: clean(out.scores.structure) };
      const covered = report.covered.map((c) => ({ ...c, hit: c.hit || out.covered.includes(c.label) })), heard = covered.filter((c) => c.hit).length, most = Math.round(limit?.(heard) ?? 100);
      const mean = (x: Partial<TalkScores>) => { const n = Object.values(x); return Math.round(n.reduce((a, b) => a + b, 0) / n.length); };
      const scores = { ...report.scores, ...four }, overall = Math.min(most, mean(spoken.typed ? four : scores));
      // Good English about something else: the saved talk keeps its low score, because the store knows nothing about the limit.
      if (overall < most || most === 100) { regrade(spoken.text, four); holdBadges(); } // a better score can win a badge: it belongs in the result, not on top of it
      const real = out.fixes.filter((f) => f.wrong.trim() && f.wrong.trim() !== f.right.trim()).slice(0, 6), low = spoken.text.toLowerCase();
      addMistakes(real.map((f) => ({ wrong: f.wrong, right: f.right, why: f.why, tag: f.topic === "word-choice" ? "tired:good" : `g-${f.topic}`, source: "ai" as const })));
      setDone({ out, scores, overall, covered, slips: real.map((f) => ({ index: low.indexOf(f.wrong.toLowerCase()), wrong: f.wrong, right: f.right, why: f.why })) });
      onChecked?.(overall, heard);
    } catch (e) {
      if (mine.signal.aborted) return;
      setError(e instanceof AiProblem ? e.message : "The AI did not answer. Try again.");
    }
    setBusy(false);
  };
  return { ready: ai.ready, checking: ai.checking, busy, error, done, run };
}

/** What only the coach can add: what worked, stronger words, and the same answer said well. */
export function CoachNotes({ out }: { out: TaskAnswer<"coach"> }) {
  return (
    <Card className="stack">
      <h3>From the AI coach</h3>
      {out.praise && <Notice colour="gum" icon="star">{out.praise}</Notice>}
      <div className="stack-s"><div className="between"><h4>Say it like this</h4><SayButton text={out.better} slow /></div><p className={s.text}>{out.better}</p></div>
      {out.upgrades.length > 0 && <div className="stack-s"><h4>Stronger words</h4>{out.upgrades.slice(0, 4).map((u, i) => <p key={i} className={s.swap}><span>{u.from}</span><Icon name="arrow" size={18} /><span className="sr">becomes</span><strong>{u.to}</strong><span className="muted">{u.why}</span></p>)}</div>}
      <p className="muted small">AI can be wrong. Check facts and numbers yourself.</p>
    </Card>
  );
}
