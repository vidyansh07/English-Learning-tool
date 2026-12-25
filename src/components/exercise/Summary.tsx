"use client";
/** End of a round: one honest number, what went wrong, and what to do about it. */
import { useEffect, useRef, useState } from "react";
import { Celebrate } from "@/components/art/Celebrate";
import { CoachSays } from "@/components/art/CoachSays";
import { ScoreRing } from "@/components/talk/Scorecard";
import { Button, Card, Icon, LinkButton, SayButton, tone, type Colour } from "@/components/ui";
import type { CoachId } from "@/engine/coaches";
import { fixHref } from "@/engine/stuck";
import type { Exercise } from "@/engine/types";
import { playSound } from "@/lib/sfx";
import type { SessionSummary } from "./contract";
import { NewBadges } from "./NewBadges";
import { askedFor, rightAnswer, sayAfter } from "./session";
import s from "./session.module.css";

export const minutes = (ms: number) => { const sec = Math.max(1, Math.round(ms / 1000)); return sec < 60 ? `${sec} sec` : `${Math.floor(sec / 60)} min${sec % 60 ? ` ${sec % 60} sec` : ""}`; };
function headline(score: number): { title: string; line: string } {
  if (score >= 0.95) return { title: "Nothing got past you", line: "Next time the questions will be a little harder." };
  if (score >= 0.8) return { title: "This is sticking", line: "You are in the best zone for learning: mostly right, a little stretched." };
  if (score >= 0.6) return { title: "A good base, with gaps", line: "The ones you missed come back sooner. That is how they stay." };
  return { title: "That was a hard round", line: "Every miss now shows us what to practise. Read the list once, then try again." };
}
export function Facts({ items, pairs }: { items: { icon: string; colour: Colour; value: string; label: string }[]; /** Two columns, when there is no ring beside it. */ pairs?: boolean }) {
  return <div className={`${s.facts} ${pairs ? s.factPairs : ""}`}>{items.map((f) => <p key={f.label} className={s.fact} style={tone(f.colour)}><Icon name={f.icon} size={22} /><span><strong>{f.value}</strong> {f.label}</span></p>)}</div>;
}
export const factsOf = (r: SessionSummary, xp = r.xp) => [
  { icon: "check", colour: "gum" as const, value: `${r.right} of ${r.total}`, label: "right" },
  { icon: "gem", colour: "lagoon" as const, value: `+${xp}`, label: "XP" },
  { icon: "bolt", colour: "wattle" as const, value: String(r.bestCombo), label: "in a row" },
  { icon: "clock", colour: "reef" as const, value: minutes(r.ms), label: "" },
];

/** A sentence with a gap is easier to remember whole, so it is shown with the answer in place. */
const blank = (ex: Exercise): string[] => (ex.kind === "gap" ? [ex.before, ex.after] : ex.kind === "type" ? ex.question.split(/_{3,}/) : []);
function Miss({ ex }: { ex: Exercise }) {
  const [before, after] = blank(ex);
  if (after === undefined) return <><p className={s.missQ}>{askedFor(ex)}</p><p className={s.missA}>{rightAnswer(ex)}</p></>;
  // "Nothing" was the right answer: show the sentence as people say it, and name the place that stays empty.
  if (ex.kind === "gap" && ex.answer === "–") return <><p>{sayAfter(ex)}</p><p className={s.missNote}>No {ex.skill === "articles" ? "article" : "extra word"} before &quot;{after.trim().split(/\s+/)[0]!.replace(/[.,!?;:]+$/, "")}&quot;</p></>;
  return <p>{before}<strong className={s.missIn}>{ex.kind === "type" ? ex.answers[0] : rightAnswer(ex)}</strong>{after}</p>;
}
/** Misses with the right answer. Long lists start short. */
export function MissList({ missed }: { missed: Exercise[] }) {
  const [all, setAll] = useState(false);
  if (!missed.length) return null;
  return (
    <Card>
      <h3 style={{ marginBottom: 6 }}>Look at {missed.length === 1 ? "this one" : `these ${missed.length}`} once more</h3>
      <div className={s.misses}>{(all ? missed : missed.slice(0, 5)).map((ex) => { const say = sayAfter(ex); return <div key={ex.id} className={s.miss}><div><Miss ex={ex} /></div>{say && <SayButton text={say} label="Hear it" />}</div>; })}</div>
      {!all && missed.length > 5 && <Button colour="plain" size="small" iconEnd="down" onClick={() => setAll(true)}>Show all {missed.length}</Button>}
    </Card>
  );
}
/** The sticking point with the most misses, if one stands out. */
export function worstTag(missed: Exercise[]): { tag: string; label: string } | null {
  const by = new Map<string, { n: number; label: string }>();
  for (const x of missed) by.set(x.tag, { n: (by.get(x.tag)?.n ?? 0) + 1, label: x.tagLabel });
  const top = [...by].sort((a, b) => b[1].n - a[1].n)[0];
  return top && top[1].n >= 2 ? { tag: top[0], label: top[1].label } : null;
}

export function Summary({ result, coach, game, lives, exitHref, onAgain }: { result: SessionSummary; coach: CoachId; game: string; lives?: boolean; exitHref: string; onAgain?: () => void }) {
  const { total, score, missed } = result, win = total > 0 && score >= 0.8;
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (total) playSound(win ? "win" : "right"); window.scrollTo({ top: 0 }); head.current?.focus({ preventScroll: true }); }, [total, win]);
  if (!total) return (
    <div className={s.between}>
      <CoachSays coach={coach} size={104}><h2 ref={head} tabIndex={-1} style={{ outline: "none" }}>Nothing to score this time</h2><p style={{ marginTop: 6 }}>You skipped these questions, so your rating did not change. The daily mix works without sound or a microphone.</p></CoachSays>
      <div className={s.actions}><LinkButton href="/play/daily" size="big">Play the daily mix</LinkButton>{onAgain && <Button size="big" colour="quiet" onClick={onAgain}>Try again</Button>}<LinkButton href={exitHref} colour="quiet" size="big">Done</LinkButton></div>
    </div>
  );
  const say = lives ? { title: `You reached question ${total}`, line: missed.length ? `${result.right} right before the run ended. It gets harder every ten questions.` : "You answered every question and kept your lives." } : headline(score);
  const weak = game === "fix" ? null : worstTag(missed);
  return (
    <div className={s.summary}>
      {win && <Celebrate />}
      <CoachSays coach={coach} mood={win ? "wow" : score >= 0.6 ? "happy" : "thinking"} size={96}><h2 ref={head} tabIndex={-1} style={{ outline: "none" }}>{say.title}</h2><p className="muted" style={{ marginTop: 4 }}>{say.line}</p></CoachSays>
      <Card><div className={s.result}><ScoreRing value={Math.round(score * 100)} label="percent" /><Facts items={factsOf(result)} /></div></Card>
      <NewBadges />
      <MissList missed={missed} />
      {weak && <LinkButton href={fixHref(weak.tag)} colour="quiet" icon="target" wide>Practise only {weak.label}</LinkButton>}
      <div className={`${s.actions} ${s.end}`}>
        {onAgain && <Button size="big" icon="refresh" onClick={onAgain}>Play again</Button>}
        <LinkButton href={exitHref} size="big" colour={onAgain ? "quiet" : undefined}>Done</LinkButton>
      </div>
    </div>
  );
}
