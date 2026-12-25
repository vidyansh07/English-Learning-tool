"use client";
import { Card, Hindi, SaveButton, SayButton } from "@/components/ui";
import type { JargonEntry } from "@/content/schema";
import { shortTerm } from "./tools";
import s from "./speaking.module.css";

export function TabooReveal({ entry }: { entry: JargonEntry }) {
  return (
    <Card>
      <div className="between" style={{ marginBottom: 12 }}><h3>{shortTerm(entry.term)}, in plain words</h3><SaveButton id={entry.id} what={entry.term} /></div>
      <dl className={s.reveal}>
        <div><dt>What it is</dt><dd>{entry.plain} <Hindi>{entry.hindi}</Hindi></dd></div>
        <div><dt>A picture for it</dt><dd>{entry.analogy}</dd></div>
        <div><dt>Say this to a client</dt><dd className="row" style={{ alignItems: "flex-start" }}><span className="grow">&ldquo;{entry.clientLine}&rdquo;</span><SayButton text={entry.clientLine} label="Listen to the client line" /></dd></div>
      </dl>
    </Card>
  );
}
