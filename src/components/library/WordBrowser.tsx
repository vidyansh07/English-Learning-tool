"use client";
/** All strong words, reached through the tired word they replace. */
import Link from "next/link";
import { memo, useDeferredValue, useMemo, useState } from "react";
import { Button, Empty, Hindi, Icon } from "@/components/ui";
import type { Strength } from "@/engine/srs";
import { capital } from "@/engine/text";
import { useReady, useStore } from "@/store/store";
import { Count, Find, overallStrength, Select, useUrlState, WORD_FACETS } from "./bits";
import { Growth } from "./Growth";
import { Marked } from "./Marked";
import c from "./common.module.css";
import s from "./words.module.css";

export interface WordItem { id: string; word: string; pos: "adjective" | "verb" | "noun" | "adverb" | "linker"; level: number; hindi: string; meaning: string; replaces: string[]; near: string[] }
const TYPES = [{ value: "", label: "Type" }, { value: "adjective", label: "Describing words" }, { value: "verb", label: "Doing words" }, { value: "noun", label: "Things and ideas" }, { value: "adverb", label: "How it is done" }, { value: "linker", label: "Linking words" }];
const LEVELS = [{ value: "", label: "Level" }, { value: "easy", label: "Everyday" }, { value: "middle", label: "Good at work" }, { value: "hard", label: "Harder" }];
const MEMORY = [{ value: "", label: "Memory" }, { value: "new", label: "New to you" }, { value: "learning", label: "Learning" }, { value: "growing", label: "Growing" }, { value: "locked", label: "Locked in" }];
const levelOf = (n: number) => (n <= 2 ? "easy" : n === 3 ? "middle" : "hard");
const START = { instead: "good", q: "", type: "", level: "", memory: "" };
const FEW = 11;

export function WordBrowser({ words }: { words: WordItem[] }) {
  const [f, update, address] = useUrlState(START), [allTired, setAllTired] = useState(false);
  const ready = useReady(), cards = useStore((st) => st.cards);
  const q = useDeferredValue(f.q.trim().toLowerCase());
  const strengths = useMemo(() => new Map(words.map((w) => [w.id, ready ? overallStrength(cards, w.id, WORD_FACETS) : "new"] as const)), [words, cards, ready]);
  const tired = useMemo(() => { const n = new Map<string, number>(); for (const w of words) for (const r of w.replaces) n.set(r, (n.get(r) ?? 0) + 1); return [...n].filter(([w, c]) => c > 1 || w === f.instead).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])); }, [words, f.instead]);
  const shown = useMemo(() => words.filter((w) =>
    (q ? [w.word, w.hindi, w.meaning, ...w.replaces, ...w.near].some((x) => x.toLowerCase().includes(q)) : !f.instead || w.replaces.includes(f.instead))
    && (!f.type || w.pos === f.type) && (!f.level || levelOf(w.level) === f.level) && (!f.memory || strengths.get(w.id) === f.memory),
  ), [words, q, f.instead, f.type, f.level, f.memory, strengths]);
  const cloud = allTired ? tired : tired.filter(([w], i) => i < FEW || w === f.instead);
  const filtered = Boolean(f.type || f.level || f.memory);

  return (
    <div className="stack">
      {address}
      <section className={s.pick} aria-labelledby="instead">
        <h2 id="instead">{f.instead && !q ? <>Instead of <span className={c.strike}>{f.instead}</span></> : "All stronger words"}</h2>
        <p className="muted">Which word do you use too often?</p>
        <div className={s.cloud}>
          {cloud.map(([w, n]) => <button key={w} type="button" className={s.tired} aria-pressed={!q && f.instead === w} style={{ "--size": `${Math.min(1.75, 1 + n * 0.028)}rem` } as React.CSSProperties} onClick={() => update({ instead: w, q: "" })}>{w}</button>)}
          <button type="button" className={s.tired} aria-pressed={!q && !f.instead} onClick={() => update({ instead: "", q: "" })}>all of them</button>
          {/* Words with only one stronger choice are found by search. */}
          {tired.length > FEW && <button type="button" className={s.toggle} aria-expanded={allTired} onClick={() => setAllTired(!allTired)}>{allTired ? "Show fewer" : `Show ${tired.length - FEW} more`}</button>}
        </div>
      </section>
      <div className={c.filter}>
        <Find label="Find a word" placeholder="Find a word or a meaning" value={f.q} onChange={(v) => update({ q: v })} />
        <div className={c.selects}>
          <Select label="Type of word" value={f.type} options={TYPES} onChange={(v) => update({ type: v })} />
          <Select label="Level" value={f.level} options={LEVELS} onChange={(v) => update({ level: v })} />
          <Select label="Memory" value={f.memory} options={MEMORY} onChange={(v) => update({ memory: v })} />
        </div>
      </div>
      <Count>{shown.length === 1 ? "1 word" : `${shown.length} words`}{f.instead && !q ? ` that beat “${f.instead}”` : ""}</Count>
      {shown.length ? <ul className={s.list}>{shown.map((w) => <li key={w.id}><Row w={w} level={strengths.get(w.id)!} query={q} /></li>)}</ul>
        : <Empty title="No word fits all of that" action={<Button colour="quiet" onClick={() => update({ ...START, instead: "" })}>Show every word</Button>}>{filtered ? "Remove a filter, or look at every word." : "Try a shorter word, or type it in Hindi."}</Empty>}
    </div>
  );
}
const Row = memo(function Row({ w, level, query }: { w: WordItem; level: Strength; query: string }) {
  return (
    <Link href={`/words/${w.id}`} className={s.row} prefetch={false}>
      <Growth level={level} size={34} label />
      <span><strong><Marked text={w.word} query={query} /></strong><Hindi>{w.hindi}</Hindi><p><Marked text={capital(w.meaning)} query={query} /></p></span>
      <Icon name="chevron" size={20} />
    </Link>
  );
});
