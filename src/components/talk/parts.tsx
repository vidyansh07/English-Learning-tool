"use client";
/** The pieces of a scorecard. */
import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { KeyPoint } from "@/content/schema";
import type { TalkReport, TalkScores } from "@/engine/speech";
import { Bar, Button, Chip, Icon, type Colour } from "@/components/ui";
import type { Slip } from "./coach";
import { LOW, markText, reasonFor, sampleFor, written, type MarkKind } from "./reasons";
import s from "./talk.module.css";

const LINES: { key: keyof TalkScores; name: string; colour: Colour }[] = [
  { key: "clarity", name: "Clarity", colour: "lagoon" }, { key: "words", name: "Words", colour: "jacaranda" }, { key: "grammar", name: "Grammar", colour: "gum" }, { key: "fluency", name: "Fluency", colour: "wattle" }, { key: "structure", name: "Structure", colour: "reef" },
];

export function ScoreRing({ value, label = "out of 100" }: { value: number; label?: string }) {
  const r = 54, len = 2 * Math.PI * r;
  return <div className={s.ring} role="img" aria-label={`Score ${value} ${label}`}><svg viewBox="0 0 124 124"><circle cx="62" cy="62" r={r} fill="none" stroke="var(--bg-2)" strokeWidth="13" /><circle className={s.arc} cx="62" cy="62" r={r} fill="none" stroke={value >= 70 ? "var(--gum)" : value >= 50 ? "var(--wattle)" : "var(--bottlebrush)"} strokeWidth="13" strokeLinecap="round" strokeDasharray={`${(len * value) / 100} ${len}`} transform="rotate(-90 62 62)" /></svg><span className={s.ringNum}>{value}</span></div>;
}
/** With `report`, every low line says why it is low. */
export function ScoreLines({ scores, typed, report }: { scores: Partial<TalkScores>; typed?: boolean; report?: TalkReport }) {
  return <div className={s.lines}>{LINES.filter((l) => scores[l.key] !== undefined && !(typed && l.key === "fluency")).map((l) => { const n = scores[l.key]!, why = report && n < LOW ? reasonFor(l.key, report) : ""; return <div key={l.key} className={s.line}><span>{l.name}</span><Bar value={n} max={100} colour={l.colour} label={l.name} /><span>{Math.round(n)}</span>{why && <p className={s.why}>{why}</p>}</div>; })}</div>;
}

/** Wrong, right, and the reason. Long lists start short. */
export function FixList({ slips, first = 3 }: { slips: Omit<Slip, "index">[]; first?: number }) {
  const [all, setAll] = useState(false), left = slips.length <= first + 1 ? 0 : slips.length - first;
  return <div>{(all || !left ? slips : slips.slice(0, first)).map((c, i) => <div key={i} className={s.fix}><span><span className="sr">You said: </span><span className={s.wrong}>{c.wrong}</span> <span className="sr">Say: </span><span className={s.right}>{c.right}</span></span><span className="muted">{c.why}</span></div>)}{!all && left > 0 && <Button colour="plain" size="small" iconEnd="down" className={s.pull} onClick={() => setAll(true)}>Show {left} more</Button>}</div>;
}

const MARK: Record<MarkKind, string> = { fix: s.mFix!, filler: s.mFill!, tired: s.mTired!, unsure: s.mUnsure! };
/** The transcript with slips, fillers, tired words and unsure phrases marked. The chips below it name each colour. */
export function Marked({ text, report, slips }: { text: string; report: TalkReport; slips: Slip[] }) {
  const pieces = useMemo(() => markText(text, report, slips.filter((c) => c.index >= 0)), [text, report, slips]);
  return <p className={s.text}>{pieces.map((p, i) => (p.kind ? <mark key={i} className={MARK[p.kind]}>{p.text}</mark> : p.text))}</p>;
}
export function Counts({ report, typed }: { report: TalkReport; typed: boolean }) {
  const chips = (list: { word: string; count: number }[], colour: Colour) => list.map((x) => <Chip key={x.word} colour={colour}>{written(x.word)}{x.count > 1 && ` × ${x.count}`}</Chip>);
  const rows: [string, ReactNode[]][] = [
    ["Unsure phrases", chips(report.hedges, "reef")],
    ["Fillers", chips(report.fillers, "wattle")],
    ["Tired words", chips(report.tired, "jacaranda")],
  ];
  const quiet = !typed && !report.fillers.length && report.words >= 25, pauses = report.pauses ?? 0;
  if (!quiet && pauses <= 2 && rows.every(([, x]) => !x.length)) return null;
  return (
    <div className="stack-s">
      {rows.filter(([, x]) => x.length).map(([name, x]) => <div key={name} className="row-wrap"><span className={s.kind}>{name}</span>{x}</div>)}
      {(quiet || pauses > 2) && <div className="row-wrap">{quiet && <Chip colour="gum" icon="check">No fillers heard</Chip>}{pauses > 2 && <Chip>{pauses} long pauses</Chip>}</div>}
    </div>
  );
}

/** The points of the task. A point that was not heard comes with a line that makes it. */
export function Points({ covered, keyPoints, text, intro }: { covered: TalkReport["covered"]; keyPoints?: KeyPoint[]; /** Where example lines come from, and the words before them. */ text?: string; intro: string }) {
  const hit = covered.filter((c) => c.hit), not = covered.filter((c) => !c.hit);
  const help = (label: string) => {
    const k = keyPoints?.find((x) => x.label === label);
    if (!k) return null;
    const line = text && sampleFor(text, k);
    return line ? <>{intro}: &ldquo;{line}&rdquo;</> : <>I listen for words such as {k.cues.slice(0, 3).map((c, i) => <span key={c}>{i > 0 && (i === 2 ? " or " : ", ")}&ldquo;{c}&rdquo;</span>)}.</>;
  };
  return (
    <div className="stack">
      {hit.length > 0 && <div className="stack-s"><h3>Points I heard</h3>{hit.map((c) => <div key={c.label} className="row" style={{ alignItems: "flex-start" }}><Icon name="check" style={{ color: "var(--gum)", marginTop: 2 }} /><span>{c.label}</span></div>)}</div>}
      {not.length > 0 && <div className="stack-s">
        <h3>{hit.length ? "I did not hear" : "I did not hear these points"}</h3>
        <ul className={s.unheard}>{not.map((c) => <li key={c.label}><strong>{c.label}</strong>{help(c.label) && <p>{help(c.label)}</p>}</li>)}</ul>
        {keyPoints && <p className="muted small">I listen for key words, so I can miss a point that you said in another way.</p>}
      </div>}
    </div>
  );
}

/** The microphone frees its own link when it leaves the screen, so make a fresh one from the recording. */
export function Playback({ audio }: { audio: Blob }) {
  const [url, setUrl] = useState("");
  useEffect(() => { const u = URL.createObjectURL(audio); setUrl(u); return () => URL.revokeObjectURL(u); }, [audio]);
  return url ? <audio controls src={url} style={{ width: "100%" }}>Your recording</audio> : null;
}
