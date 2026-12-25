"use client";
import { useState } from "react";
import { Animal } from "@/components/art/Animal";
import { Bubble, Button, Card, Icon, Segmented, Sheet } from "@/components/ui";
import { FixList } from "@/components/talk/parts";
import { notClear, written } from "@/components/talk/reasons";
import { Scorecard } from "@/components/talk/Scorecard";
import { AskListener } from "./AskListener";
import type { Answer } from "./hooks";
import { LISTENERS, type Idea, type ListenerId, type Told } from "./listeners";
import s from "./listeners.module.css";

/** Three seats in a row. The one who is asking sits forward. */
export function Bench({ now, heard }: { now: ListenerId | null; heard: ReadonlySet<ListenerId> }) {
  return (
    <ul className={s.bench}>
      {LISTENERS.map((l) => (
        <li key={l.id} className={`${s.seat} ${l.id === now ? s.now : ""} ${now && l.id !== now ? s.waiting : ""}`} aria-current={l.id === now ? "step" : undefined}>
          <Animal name={l.animal} mood={l.id === now ? "thinking" : heard.has(l.id) ? "happy" : "calm"} size={l.id === now ? 92 : 68} />
          <strong>{l.name}{heard.has(l.id) && <Icon name="check" size={17} className={s.tick} />}</strong>
          <span className="muted small">{l.who}</span>
        </li>
      ))}
    </ul>
  );
}
/** The question, with the tail pointing up at the listener who asks it. */
export function Question({ who, text, tip }: { who: ListenerId; text: string; tip: string }) {
  const at = LISTENERS.findIndex((l) => l.id === who);
  return <div className={s.ask} style={{ "--at": `${16.67 + at * 33.33}%` } as React.CSSProperties}><Bubble tail="none"><p className={s.asks}>&ldquo;{text}&rdquo;</p><p className="muted" style={{ marginTop: 6 }}>{tip}</p></Bubble></div>;
}

const ROWS: { name: string; value: (t: Told) => string; note?: (t: Told) => string }[] = [
  { name: "Words in a sentence", value: (t) => (t.perSentence ? String(t.perSentence) : "–"), note: (t) => (t.estimated ? "about" : "") },
  { name: "Tech words", value: (t) => String(t.jargon.length), note: (t) => t.jargon.slice(0, 3).join(", ") },
  { name: "Tired words", value: (t) => String(t.tired.length), note: (t) => t.tired.slice(0, 3).join(", ") },
  { name: "Comparison", value: (t) => (t.comparison ? "Yes" : "No") },
];
export function CompareTable({ told }: { told: Told[] }) {
  return (
    <table className={s.table}>
      <caption className="sr">Your three explanations, side by side</caption>
      <thead><tr><td />{told.map((t) => { const l = LISTENERS.find((x) => x.id === t.id)!; return <th key={t.id} scope="col"><Animal name={l.animal} mood="happy" size={52} />{l.name}</th>; })}</tr></thead>
      <tbody>{ROWS.map((r) => <tr key={r.name}><th scope="row">{r.name}</th>{told.map((t) => <td key={t.id}><strong>{r.value(t)}</strong>{r.note?.(t) && <span>{r.note(t)}</span>}</td>)}</tr>)}</tbody>
    </table>
  );
}

/** Advice that fits any listener. "Problem, what you did, result" would be wrong for a ten-year-old. */
const HERE = new Set(["talk:length", "talk:unsure", "talk:fillers", "talk:pace"]);

/** On a phone one transcript at a time, on a wide screen all three together. */
export function Transcripts({ told, answers, idea }: { told: Told[]; answers: Partial<Record<ListenerId, Answer>>; idea: Idea }) {
  const [show, setShow] = useState<ListenerId>(told[0]!.id), [sheet, setSheet] = useState<ListenerId | null>(null);
  const open = sheet && answers[sheet];
  return (
    <div>
      <div className={s.pick}><Segmented label="Whose explanation?" value={show} options={told.map((t) => ({ value: t.id, label: LISTENERS.find((l) => l.id === t.id)!.name }))} onChange={setShow} /></div>
      <div className={s.three}>
        {told.map((t) => { const l = LISTENERS.find((x) => x.id === t.id)!; return (
          <Card key={t.id} as="article" className={`${s.said} ${t.id === show ? s.shown : ""}`}>
            <h3>What {l.name} heard</h3>
            <p>&ldquo;{t.text}&rdquo;</p>
            {t.report.corrections.length > 0 ? <div><h4 style={{ marginBottom: 8 }}>Fix these</h4><FixList slips={t.report.corrections} first={2} /></div> : (HERE.has(t.report.focus.tag) || notClear(t.report)) && <div><h4>{written(t.report.focus.title)}</h4><p className="muted">{t.report.focus.detail}</p></div>}
            <div className="stack-s">
              <div><Button colour="plain" size="small" icon="chart" style={{ marginLeft: -12 }} onClick={() => setSheet(t.id)}>Scorecard, {t.report.overall}</Button></div>
              <AskListener topic={idea.entry?.term ?? idea.label} listener={l.brief} text={t.text} animal={l.animal} label={`Ask ${l.name}`} />
            </div>
          </Card>
        ); })}
      </div>
      <Sheet open={Boolean(open)} onClose={() => setSheet(null)} label="Full scorecard">
        {open && <div className="stack"><div className="between"><h2>For {LISTENERS.find((l) => l.id === sheet)!.name}</h2><Button colour="quiet" size="small" onClick={() => setSheet(null)}>Close</Button></div><Scorecard report={open.report} spoken={open.spoken} task={`Answer this question: ${idea.asks[sheet!]}`} model={idea.entry && (sheet === "child" ? idea.entry.analogy : sheet === "client" ? idea.entry.clientLine : idea.entry.plain)} /></div>}
      </Sheet>
    </div>
  );
}
