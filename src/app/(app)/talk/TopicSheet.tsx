"use client";
import { useState } from "react";
import { Button, ChipButton, IconButton, Sheet, TextArea } from "@/components/ui";
import { STAGE_NAMES, TOPICS, type Topic } from "@/components/games/speaking/topics";
import { STAGES, type Stage } from "@/content/schema";
import type { Choice } from "./StageNow";
import s from "./talk-home.module.css";

/** Pick a ready topic by type, or write your own: "tomorrow's call with the builder". */
export function TopicSheet({ open, onClose, onPick, show }: { open: boolean; onClose: () => void; onPick: (c: Choice) => void; show: (t: Topic) => Choice }) {
  const [stage, setStage] = useState<Stage>("intro"), [own, setOwn] = useState("");
  return (
    <Sheet open={open} onClose={onClose} label="Choose a topic">
      <div className="stack">
        <div className="between"><h2>What do you want to talk about?</h2><IconButton name="x" label="Close" onClick={onClose} /></div>
        <form className="stack-s" onSubmit={(e) => { e.preventDefault(); const text = own.trim(); if (text) { onPick({ id: `own-${text}`, text }); setOwn(""); } }}>
          <TextArea label="Your own topic" rows={2} style={{ minHeight: 0 }} maxLength={200} placeholder="For example: tomorrow's call with a builder about his website" value={own} onChange={(e) => setOwn(e.target.value)} />
          <div><Button type="submit" disabled={!own.trim()}>Use my topic</Button></div>
        </form>
        <h3>Or pick one of these</h3>
        <div className="row-wrap" role="group" aria-label="Type of talk">{STAGES.map((x) => <ChipButton key={x} on={x === stage} onClick={() => setStage(x)}>{STAGE_NAMES[x]}</ChipButton>)}</div>
        <ul className={s.topics}>{TOPICS.filter((t) => t.stage === stage).map((t) => { const c = show(t); return <li key={t.id}><button type="button" onClick={() => onPick(c)}>{c.text}</button></li>; })}</ul>
      </div>
    </Sheet>
  );
}
