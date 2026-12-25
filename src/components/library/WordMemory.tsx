"use client";
/** How well this word sits in memory, and a short practice round for it. */
import { useMemo, useState } from "react";
import { Button, IconButton, Sheet, Skeleton } from "@/components/ui";
import type { WordEntry } from "@/content/schema";
import { makersFrom } from "@/engine/makers";
import { strength } from "@/engine/srs";
import { useReady, useStore } from "@/store/store";
import { overallStrength, WORD_FACETS } from "./bits";
import { Growth, STRENGTH } from "./Growth";
import { Practice } from "./Practice";
import s from "./words.module.css";

const FACET: Record<string, string> = { mean: "Meaning", syn: "One close word", multi: "Every close word", ant: "Opposite", ladder: "Weak to strong", recall: "From memory", say: "Saying it" };
export function WordMemory({ word }: { word: WordEntry }) {
  const ready = useReady(), cards = useStore((st) => st.cards);
  if (!ready) return <Skeleton h={190} />;
  const level = overallStrength(cards, word.id, WORD_FACETS);
  return (
    <section className={s.memory} aria-labelledby="memory">
      <div className={s.memoryTop}><Growth level={level} size={58} /><div><h2 id="memory">{STRENGTH[level].label} in your memory</h2><p className="muted">{STRENGTH[level].line}</p></div></div>
      {level !== "new" && <ul className={s.facets}>{Object.entries(FACET).filter(([f]) => f !== "ladder" || word.ladder).map(([f, name]) => { const l = strength(cards[`${word.id}:${f}`]); return <li key={f}><Growth level={l} size={26} /><span>{name}<small>{STRENGTH[l].label}</small></span></li>; })}</ul>}
    </section>
  );
}
export function PractiseWord({ word }: { word: WordEntry }) {
  const [open, setOpen] = useState(false);
  // Match-up needs other words, so it stays in the games.
  const makers = useMemo(() => makersFrom({ words: [word] }).filter((m) => m.kind !== "match"), [word]);
  return <>
    <Button icon="bolt" onClick={() => setOpen(true)}>Practise this word</Button>
    <Sheet open={open} onClose={() => setOpen(false)} label={`Practise ${word.word}`}>
      <div className="stack"><div className="between"><h2>Practise {word.word}</h2><IconButton name="x" label="Close" onClick={() => setOpen(false)} style={{ margin: "-8px -10px -8px 0" }} /></div><Practice makers={makers} count={5} onClose={() => setOpen(false)} more={{ href: "/play/word-upgrade", label: "Play a word game" }} /></div>
    </Sheet>
  </>;
}
