"use client";
/** The big part of a feed card. Every kind has its own layout, so no two swipes look the same. */
import { useState, type ReactNode } from "react";
import { Hindi, Icon } from "@/components/ui";
import type { AussiePhrase, Hook, Phrase, TrendWord, Upgrade, WordEntry } from "@/content/schema";
import { useSettings } from "@/store/store";
import { upgraded, type FeedItem } from "./feed-data";
import s from "./feed.module.css";

export function FeedFace({ card, onPeek }: { card: FeedItem; /** The learner opened a hidden part. */ onPeek?: () => void }) {
  switch (card.kind) {
    case "phrase": return <PhraseFace p={card.item} />;
    case "hook": return <HookFace h={card.item} />;
    case "trend": return <TrendFace t={card.item} />;
    case "upgrade": return <UpgradeFace u={card.item} />;
    case "aussie": return <SignFace a={card.item} />;
    case "word": return <WordFace w={card.item} />;
    case "recall": return <RecallFace p={card.item} onPeek={onPeek} />;
  }
}
const fit = (text: string) => (text.length > 70 ? s.fitS : text.length > 42 ? s.fitM : s.fitL);

function Peek({ closed, children, onOpen }: { closed: string; children: ReactNode; onOpen?: () => void }) {
  const [open, setOpen] = useState(false);
  return open ? <div className={s.peeked} role="status">{children}</div> : <button type="button" className={s.peek} onClick={() => { setOpen(true); onOpen?.(); }}><Icon name="chat" size={18} />{closed}</button>;
}

function PhraseFace({ p }: { p: Phrase }) {
  return (
    <div className={s.phrase}>
      <div className={s.speech}><p className={`${s.big} ${fit(p.text)}`}>{p.text}</p><p className={s.hindi}><Hindi>{p.hindi}</Hindi></p></div>
      <Peek closed="What people say instead"><p className={s.instead}><span className={s.cross}><Icon name="x" size={15} /></span><span><span className="sr">Weaker: </span><s>{p.insteadOf}</s></span></p></Peek>
    </div>
  );
}
function HookFace({ h }: { h: Hook }) {
  return (
    <div className={s.hook}>
      <p className={s.weak}><span className="sr">Weak first line: </span><s>{h.weak}</s></p>
      <p className={`${s.big} ${fit(h.strong)}`}>{h.strong}</p>
      <p className={s.pattern}><strong>Copy the pattern</strong>{h.pattern}</p>
    </div>
  );
}
function TrendFace({ t }: { t: TrendWord }) {
  const line = t.tiredness === 1 ? "Still fresh. Once a post is enough." : t.tiredness === 2 ? "Getting tired." : "Everybody uses it. Readers skip it.";
  const fresh = t.fresher.slice(0, t.fresher.slice(0, 3).join("").length > 44 ? 2 : 3);
  return (
    <div className={s.trend}>
      <div className={s.sticker} data-tired={t.tiredness}><p>{t.tiredness === 1 ? t.word : <s>{t.word}</s>}</p></div>
      <p className={s.wear}><span className={s.dots} aria-hidden="true">{[1, 2, 3].map((n) => <i key={n} data-on={n <= t.tiredness || undefined} />)}</span>{line}</p>
      <div><h3>Say this</h3><ul className={s.fresh}>{fresh.map((f) => <li key={f}>{f}</li>)}</ul></div>
      <p className={s.line}>{t.fresherExample}</p>
    </div>
  );
}
function UpgradeFace({ u }: { u: Upgrade }) {
  const [before, after] = upgraded(u);
  return (
    <div className={s.upgrade}>
      <p className={s.from}><span className="sr">Weak: </span><s>{u.weak}</s></p>
      <div className={s.to}><p className={s.huge}>{u.strong}</p><p className={s.line}>{before}<mark>{before ? u.strong : u.strong.charAt(0).toUpperCase() + u.strong.slice(1)}</mark>{after}</p></div>
    </div>
  );
}
const USE = { "client-safe": { icon: "check", text: "Client-safe" }, "casual-only": { icon: "user", text: "Casual only" }, "understand-only": { icon: "info", text: "Understand only" } } as const;
function SignFace({ a }: { a: AussiePhrase }) {
  return (
    <div className={s.road}>
      <div className={s.sign}><p className={a.phrase.length > 14 ? s.signSmall : undefined}>{a.phrase}</p></div>
      <span className={s.post} aria-hidden="true" />
      <div className={s.plate}><p className={s.meaning}>{a.meaning.charAt(0).toUpperCase() + a.meaning.slice(1)}</p><p className={s.quote}>{a.example}</p><p className={s.use}><Icon name={USE[a.use].icon} size={18} />{USE[a.use].text}</p></div>
    </div>
  );
}
function WordFace({ w }: { w: WordEntry }) {
  const steps = w.ladder ?? [w.replaces[0]!, w.word];
  const [before, hit, after] = w.examples[0]!.text.split("**");
  return (
    <div className={s.word}>
      <div><p className={w.word.length > 11 ? s.hugeSmall : s.huge}>{w.word}</p><p className={s.meaning}>{w.meaning.charAt(0).toUpperCase() + w.meaning.slice(1)}. <Hindi>{w.hindi}</Hindi></p></div>
      <ol className={s.stairs} aria-label={w.ladder ? "From weak to strong" : "Tired word, better word"} style={{ gridTemplateColumns: `repeat(${steps.length}, 1fr)` }}>{steps.map((x, i) => <li key={x} data-me={x === w.word || undefined} style={{ height: `${44 + ((i + 1) / steps.length) * 62}px` }}><span>{x}</span></li>)}</ol>
      <p className={s.line}>{before}<mark>{hit}</mark>{after}</p>
    </div>
  );
}
function RecallFace({ p, onPeek }: { p: Phrase; onPeek?: () => void }) {
  const { hindi } = useSettings();
  return (
    <div className={s.recall}>
      <p className={s.ask}>{hindi ? "You saw this a moment ago. Say it in English, out loud." : "You saw the better version of this line. Say it out loud."}</p>
      <p className={`${s.big} ${s.fitM}`} lang={hindi ? "hi" : undefined}>{hindi ? p.hindi : p.insteadOf}</p>
      <Peek closed="Show the line" onOpen={onPeek}><p className={s.answer}>{p.text}</p></Peek>
    </div>
  );
}
