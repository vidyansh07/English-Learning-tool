"use client";
import { Card, Hindi, Icon, LinkButton, SaveButton, SayButton } from "@/components/ui";
import type { WordEntry } from "@/content/schema";
import { plain } from "@/engine/text";
import { Example } from "./GameParts";
import s from "./speaking.module.css";

/** The six words before the clock starts, with just enough meaning to use them. */
export function WordTickets({ words }: { words: WordEntry[] }) {
  return (
    <ul className={s.tickets}>
      {words.map((w, i) => (
        <li key={w.id} className={`${s.ticket} ${w.pos === "linker" ? s.linker : ""}`} style={{ animationDelay: `${i * 45}ms` }}>
          <strong>{w.word}</strong>
          <span>{w.meaning}</span>
          <Hindi>{w.hindi}</Hindi>
        </li>
      ))}
    </ul>
  );
}
/** After the round: what was used, and a real sentence for each word that was not. */
export function WordReview({ words, used }: { words: WordEntry[]; used: ReadonlySet<string> }) {
  const hit = words.filter((w) => used.has(w.word)), missed = words.filter((w) => !used.has(w.word));
  return (
    <Card className="stack">
      {hit.length > 0 && <div className="stack-s"><h3>You used</h3><div className={s.used}>{hit.map((w) => <span key={w.id} className={s.usedWord}><Icon name="check" size={18} />{w.word}</span>)}</div></div>}
      {missed.length > 0 && <div><h3 style={{ marginBottom: 12 }}>{hit.length ? "Try these next time" : "Here is how each word sounds in a sentence"}</h3>{missed.map((w) => { const ex = w.examples.find((e) => e.context === "client") ?? w.examples[0]!; return (
        <div key={w.id} className={s.unused}>
          <div className="between"><strong>{w.word}</strong><span className="row" style={{ gap: 0 }}><SayButton text={plain(ex.text)} label={`Listen to the example for ${w.word}`} /><SaveButton id={w.id} what={w.word} /></span></div>
          <p><Example text={ex.text} /></p>
        </div>
      ); })}</div>}
      {missed.length === 0 && <p>Every word found its place. Use one of them in a real message today, and it is yours.</p>}
      {missed[0] && <div><LinkButton href={`/words/${missed[0].id}`} colour="plain" size="small" iconEnd="arrow">Learn &ldquo;{missed[0].word}&rdquo;</LinkButton></div>}
    </Card>
  );
}
