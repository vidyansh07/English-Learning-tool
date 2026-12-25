"use client";
import { useEffect, useMemo, useState } from "react";
import { Button, Chip, ChipButton, Empty, Field, IconButton, SayButton } from "@/components/ui";
import type { StressWord } from "@/content/schema";
import { speak } from "@/lib/speech/tts";
import { BeatDots, Beats } from "./Beats";
import { beatKey } from "./sounds";
import s from "./stress-book.module.css";

const COUNT = ["", "", "Two beats", "Three beats", "Four beats", "Five beats", "Six beats"];
/** Work words sorted by rhythm: words with the same pattern feel the same when you tap them. */
export function StressBook({ words }: { words: StressWord[] }) {
  const [find, setFind] = useState(""), [only, setOnly] = useState(""), [open, setOpen] = useState<StressWord | null>(null), [plays, setPlays] = useState(0);
  const groups = useMemo(() => {
    const m = new Map<string, StressWord[]>();
    for (const w of words) { const k = beatKey(w.syllables.length, w.stress); (m.get(k) ?? m.set(k, []).get(k)!).push(w); }
    return [...m].sort((a, b) => a[0].length - b[0].length || a[0].indexOf("O") - b[0].indexOf("O"));
  }, [words]);
  const q = find.trim().toLowerCase();
  const shown = groups.filter(([k]) => !only || k === only).map(([k, list]) => [k, q ? list.filter((w) => w.word.includes(q)) : list] as const).filter(([, list]) => list.length);
  const pick = (w: StressWord) => { setOpen(w); setPlays((n) => n + 1); void speak(w.word); };
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(null); }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, []);

  // Library search links to one word: open it.
  useEffect(() => { const jump = () => { const w = words.find((x) => x.id === decodeURIComponent(location.hash.slice(1))); if (w) { setFind(""); setOnly(""); setOpen(w); setTimeout(() => document.getElementById(w.id)?.scrollIntoView({ block: "center" }), 80); } }; jump(); window.addEventListener("hashchange", jump); return () => window.removeEventListener("hashchange", jump); }, [words]);

  return (
    <div className={s.layout}>
      <div className="stack">
        <Field label="Find a word" type="search" placeholder="invoice, strategy, NDIS…" value={find} onChange={(e) => setFind(e.target.value)} />
        <div className={s.filters} role="group" aria-label="Rhythm">
          <ChipButton on={!only} onClick={() => setOnly("")}>All {words.length}</ChipButton>
          {groups.filter(([, list]) => list.length >= 4).map(([k, list]) => <ChipButton key={k} on={only === k} onClick={() => setOnly(only === k ? "" : k)}><BeatDots pattern={k} /><span className="num" style={{ marginLeft: 4 }}>{list.length}</span></ChipButton>)}
        </div>
        {shown.length === 0 && <Empty title={`No “${find.trim()}” in this list`} action={<Button colour="quiet" onClick={() => { setFind(""); setOnly(""); }}>Show all words</Button>}>{only ? "Try another rhythm, or show all words." : "Check the spelling, or look for a shorter part of the word."}</Empty>}
        {shown.map(([k, list]) => (
          <section key={k} className={s.group} aria-label={`${COUNT[k.length]}, strong beat number ${k.indexOf("O") + 1}`}>
            <h2 className={s.head}><BeatDots pattern={k} /><span>{COUNT[k.length]}</span></h2>
            <ul className={s.words}>{list.map((w) => <li key={w.id} id={w.id}><button type="button" className={`${s.word} ${open?.id === w.id ? s.on : ""}`} aria-pressed={open?.id === w.id} onClick={() => pick(w)}><Beats syllables={w.syllables} stress={w.stress} size="s" play={open?.id === w.id ? plays : undefined} /></button></li>)}</ul>
          </section>
        ))}
      </div>
      <div className={s.side}>
        {open ? (
          <div className={s.panel} role="region" aria-label={`About ${open.word}`} aria-live="polite">
            <div className={s.top}>
              <Beats syllables={open.syllables} stress={open.stress} size={open.word.length > 9 ? "m" : "l"} play={plays} />
              <span className={s.acts}><IconButton name="volume" label="Hear it again" onClick={() => pick(open)} /><IconButton name="turtle" label="Hear it slowly" onClick={() => { setPlays((n) => n + 1); void speak(open.word, { rate: 0.55 }); }} /><IconButton name="x" label="Close" onClick={() => setOpen(null)} /></span>
            </div>
            <div className={s.example}><p>{open.sentence}</p><SayButton text={open.sentence} label="Hear the sentence" /></div>
            {open.note && <p className={s.note}>{open.note}</p>}
          </div>
        ) : <div className={s.hint}><Chip icon="volume" colour="reef">Tap a word</Chip><p className="muted">Hear it, see its beats, and get a sentence to use it in.</p></div>}
      </div>
    </div>
  );
}
