"use client";
/** The three short steps between hearing a story and seeing the score: words, questions, retelling. */
import { useEffect, useRef, useState } from "react";
import { TalkBox, type Spoken } from "@/components/talk/TalkBox";
import { Button, Icon, Notice, SayButton, Sheet } from "@/components/ui";
import type { Story } from "@/content/schema";
import { mentions, tokens, wordCount } from "@/engine/text";
import { buzz, playSound } from "@/lib/sfx";
import { useSettings } from "@/store/store";
import dock from "./memory.module.css";
import m from "./story.module.css";

/** The sentence a word comes from, so its meaning arrives with a picture. */
function sentenceWith(story: Story, word: string): string {
  for (const p of story.paragraphs) for (const s of p.match(/[^.!?]+[.!?]+['"]?/g) ?? [p]) if (s.toLowerCase().includes(word.toLowerCase())) return s.trim();
  return "";
}
export function Words({ story, onNext }: { story: Story; onNext: () => void }) {
  const [open, setOpen] = useState<Set<number>>(new Set());
  const left = story.vocab.length - open.size;
  return (
    <>
      <header className={dock.head}><h2>Do you know these words?</h2><p className="muted">Say the meaning to yourself first. Then tap to check.</p></header>
      <ul className={m.wordList}>{story.vocab.map((v, i) => { const on = open.has(i), s = on ? sentenceWith(story, v.word) : ""; return (
        <li key={v.word} data-open={on || undefined}>
          <div className="between"><button type="button" className={m.wordBtn} aria-expanded={on} onClick={() => { playSound("tap"); setOpen((o) => { const n = new Set(o); if (n.has(i)) n.delete(i); else n.add(i); return n; }); }}>{v.word}<Icon name="down" /></button><SayButton text={v.word} /></div>
          {on && <div className={m.wordOpen}><p>{v.meaning}</p>{s && <p className="muted small">{s}</p>}</div>}
        </li>); })}</ul>
      <div className={dock.dock}><p className="muted center" aria-live="polite">{left ? `${left} ${left === 1 ? "word" : "words"} still closed` : "All open. You will need them soon."}</p><Button size="big" wide onClick={onNext}>Go to the questions</Button></div>
    </>
  );
}

export function Questions({ story, onNext }: { story: Story; onNext: (right: number, total: number) => void }) {
  const list = story.questions.slice(0, 3);
  const [n, setN] = useState(0), [picked, setPicked] = useState<number | null>(null), [right, setRight] = useState(0);
  const next = useRef<HTMLDivElement>(null), title = useRef<HTMLHeadingElement>(null), q = list[n]!, ok = picked === q.answer;
  const pick = (i: number) => { if (picked !== null || i >= q.options.length) return; const good = i === q.answer; setPicked(i); playSound(good ? "right" : "wrong"); if (good) setRight(right + 1); else buzz(30); };
  useEffect(() => {
    const key = (e: KeyboardEvent) => { const i = Number(e.key) - 1; if (i >= 0 && i < 4 && !e.metaKey && !e.ctrlKey && !e.altKey) pick(i); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  useEffect(() => { if (picked !== null) next.current?.querySelector("button")?.focus({ preventScroll: true }); else if (n) title.current?.focus({ preventScroll: true }); }, [picked, n]);
  return (
    <>
      <header className={dock.head}><p className="muted num">Question {n + 1} of {list.length}</p><h2 ref={title} tabIndex={-1}>{q.q}</h2></header>
      <div className={m.options} key={n}>{q.options.map((o, i) => <button key={o} type="button" className={m.option} disabled={picked !== null} data-state={picked === null ? undefined : i === q.answer ? "right" : i === picked ? "wrong" : "off"} onClick={() => pick(i)}><span className="num" aria-hidden="true">{picked !== null && i === q.answer ? <Icon name="check" size={18} /> : picked === i ? <Icon name="x" size={18} /> : i + 1}</span>{o}{picked !== null && i === q.answer && <span className="sr"> (right answer)</span>}</button>)}</div>
      <div className={dock.dock} ref={next}>
        <div aria-live="polite">{picked !== null && <Notice colour={ok ? "gum" : "bottlebrush"} icon={ok ? "check" : "info"}>{ok ? "Yes. " : ""}{q.why}</Notice>}</div>
        {picked !== null && <Button size="big" wide onClick={() => { if (n + 1 < list.length) { setPicked(null); setN(n + 1); } else onNext(right, list.length); }}>{n + 1 < list.length ? "Next question" : "Now tell the story"}</Button>}
      </div>
    </>
  );
}

const STARTERS = "\"This is a story about …\", \"The problem was …\", \"Then …\" and \"In the end …\"";
export function Retell({ story, onDone, onSkip }: { story: Story; onDone: (s: Spoken) => void; onSkip: () => void }) {
  const { timers } = useSettings();
  const [hit, setHit] = useState<Set<number>>(new Set()), [peek, setPeek] = useState(false), [short, setShort] = useState(false);
  const live = (text: string) => {
    const t = tokens(text), found = story.keyPoints.flatMap((k, i) => (k.cues.some((c) => mentions(t, c)) ? [i] : []));
    if (found.some((i) => !hit.has(i))) { playSound("tick"); setHit((h) => new Set([...h, ...found])); }
  };
  return (
    <>
      <header className={dock.head}><h2>Tell it your way</h2><p className="muted">Imagine a client asks, "Any good stories?" Use your own words. A point is ticked when I hear it.</p></header>
      <ul className={m.beats}>{story.keyPoints.map((k, i) => <li key={k.label} data-hit={hit.has(i) || undefined}><span className={m.beatDot}>{hit.has(i) ? <Icon name="check" size={18} /> : <span className="num">{i + 1}</span>}</span>{k.label}{hit.has(i) && <span className="sr"> (said)</span>}</li>)}</ul>
      <p className={m.starters}>Stuck? Start your sentences with {STARTERS}.</p>
      <div className={m.retellBox}>
        {short && <Notice>That was very short. Say at least two sentences, so there is something to coach.</Notice>}
        <TalkBox maxSeconds={timers ? 90 : undefined} startLabel="Tap and tell the story" onLive={live} onDone={(s) => { live(s.text); if (wordCount(s.text) < 8) { setShort(true); return; } onDone(s); }} />
        <div className="row-wrap" style={{ justifyContent: "center" }}><Button colour="plain" size="small" icon="book" onClick={() => setPeek(true)}>Look at the story</Button><Button colour="plain" size="small" onClick={onSkip}>Skip the retell</Button></div>
      </div>
      <Sheet open={peek} onClose={() => setPeek(false)} label={story.title}><div className="stack"><div className="between"><h2>{story.title}</h2><Button colour="quiet" size="small" onClick={() => setPeek(false)}>Close</Button></div>{story.paragraphs.map((p, i) => <p key={i}>{p}</p>)}</div></Sheet>
    </>
  );
}
