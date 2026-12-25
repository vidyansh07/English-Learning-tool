"use client";
/** The notebook of mistakes: what you said, what works, and why. */
import { useState } from "react";
import { FixPair } from "@/components/library/FixPair";
import { Button, Chip, Empty, IconButton, LinkButton, PageHead, Segmented, Skeleton } from "@/components/ui";
import { fixHref } from "@/engine/stuck";
import type { Mistake } from "@/engine/types";
import { useAi } from "@/lib/ai";
import { useNow, useReady, useStore } from "@/store/store";
import { dayName } from "@/app/(app)/talk/talks";
import { drillTopic, topicName } from "./drill";
import { plural } from "./numbers";
import s from "./notebook.module.css";

type Source = "all" | Mistake["source"];
const PAGE = 12, FROM: Record<Mistake["source"], string> = { exercise: "Question", talk: "Talk", ai: "AI coach" };
export function Notebook() {
  const ready = useReady(), mistakes = useStore((st) => st.mistakes);
  return (
    <div className={s.page}>
      <PageHead title="Mistakes notebook" back={{ href: "/progress", label: "Progress" }}>{ready && mistakes.length > 0 ? `${plural(mistakes.length, "line")} to learn from. Practise one until it feels normal, then delete it.` : "Every miss lands here with the right version and the reason."}</PageHead>
      {!ready ? <><Skeleton h={52} /><Skeleton h={220} /><Skeleton h={220} /></> : mistakes.length ? <List /> : <Empty title="Nothing here yet" action={<LinkButton href="/play/daily">Play the daily mix</LinkButton>}>A wrong answer or a slip in a talk will appear here. That is good news: it shows you what to fix.</Empty>}
    </div>
  );
}
function List() {
  const st = useStore(), now = useNow(), ai = useAi(), [source, setSource] = useState<Source>("all"), [many, setMany] = useState(PAGE), [gone, setGone] = useState<Mistake | null>(null);
  const list = [...st.mistakes].reverse(), shown = list.filter((m) => source === "all" || m.source === source), topic = drillTopic(st);
  const has = (x: Source) => x === "all" || list.some((m) => m.source === x), tabs = ([["all", "All"], ["exercise", "Questions"], ["talk", "Talks"], ["ai", "AI coach"]] as const).filter(([v]) => has(v));
  const drop = (m: Mistake) => { st.removeMistake(m.id); setGone(m); };
  const undo = () => { if (gone) { const { wrong, right, why, tag, source: from } = gone; st.addMistakes([{ wrong, right, why, tag, source: from }]); setGone(null); } };
  return (
    <>
      <div className={s.tools}>
        {tabs.length > 2 && <Segmented<Source> label="Where the mistake came from" value={source} onChange={(v) => { setSource(v); setMany(PAGE); }} options={tabs.map(([value, label]) => ({ value, label }))} />}
        {ai.ready && topic && <LinkButton href="/progress/mistakes/drill" colour="jacaranda" icon="sparkle">Make me a new drill</LinkButton>}
      </div>
      {gone && <p className={s.gone} role="status"><span>Deleted.</span><Button size="small" colour="quiet" onClick={undo}>Undo</Button></p>}
      <ul className={s.lines}>
        {shown.slice(0, many).map((m) => <li key={m.id}><Line m={m} when={dayName(m.at, now)} label={st.tagNames[m.tag] ?? topicName(m.tag)} onDrop={() => drop(m)} /></li>)}
      </ul>
      {!shown.length && <p className="muted">Nothing from here any more.</p>}
      {shown.length > many && <Button colour="quiet" wide onClick={() => setMany(many + PAGE)}>Show {Math.min(PAGE, shown.length - many)} more</Button>}
    </>
  );
}
function Line({ m, when, label, onDrop }: { m: Mistake; when: string; label: string; onDrop: () => void }) {
  // Choice questions are saved as "question → answer".
  const cut = m.right.lastIndexOf(" → "), question = cut > 0 && m.wrong.startsWith(m.right.slice(0, cut + 3)) ? m.right.slice(0, cut) : null;
  return (
    <article className={s.line}>
      {question && <p className={s.question}>{question}</p>}
      <FixPair wrong={question ? m.wrong.slice(cut + 3) : m.wrong} right={question ? m.right.slice(cut + 3) : m.right} />
      {m.why && <p className={s.why}>{m.why}</p>}
      <p className={`small muted ${s.when}`}>{FROM[m.source]}, {/^(Today|Yesterday)$/.test(when) ? when.toLowerCase() : when}</p>
      <div className={s.foot}>
        <LinkButton href={`${fixHref(m.tag)}&from=/progress/mistakes`} size="small" colour="quiet">Practise {label}</LinkButton>
        <IconButton name="trash" label={`Delete: ${m.right}`} onClick={onDrop} />
      </div>
    </article>
  );
}
