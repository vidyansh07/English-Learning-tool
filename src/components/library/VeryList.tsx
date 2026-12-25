"use client";
/** "very fast" → "lightning-fast", with a cover-the-answers mode to test yourself. */
import { useDeferredValue, useMemo, useState } from "react";
import { Button, ChipButton, Empty, SaveButton, SayButton } from "@/components/ui";
import type { Upgrade } from "@/content/schema";
import { articleFor } from "@/engine/grammar-check";
import { Count, Find, useUrlState } from "./bits";
import { Marked } from "./Marked";
import { useHashScroll } from "./PairList";
import c from "./common.module.css";
import s from "./extras.module.css";

export function VeryList({ items }: { items: Upgrade[] }) {
  const [f, update, address] = useUrlState({ q: "" }), q = useDeferredValue(f.q.trim().toLowerCase());
  const [covered, setCovered] = useState(false), [open, setOpen] = useState<Set<string>>(new Set());
  const shown = useMemo(() => (q ? items.filter((u) => [u.weak, u.strong, ...u.alternatives].some((x) => x.toLowerCase().includes(q))) : items), [items, q]);
  useHashScroll();
  return (
    <div className="stack">
      {address}
      <Find label="Find a word" placeholder="very …" value={f.q} onChange={(v) => update({ q: v })} />
      <div className={s.test}><Count>{shown.length === 1 ? "1 swap" : `${shown.length} swaps`}</Count><ChipButton on={covered} onClick={() => { setCovered(!covered); setOpen(new Set()); }}>Cover the strong words</ChipButton></div>
      {covered && <p className="muted">Say your answer first, then tap to check yourself.</p>}
      {!shown.length && <Empty title="No swap for that yet" action={<Button colour="quiet" onClick={() => update({ q: "" })}>Show every swap</Button>}>Type the word after &ldquo;very&rdquo;, like good or tired.</Empty>}
      <ul className={s.very}>
        {shown.map((u) => {
          const hidden = covered && !open.has(u.id);
          return (
            <li key={u.id} id={u.id} className={s.vrow}>
              <div>
                <p className={`${s.weak} ${hidden ? "" : c.strike}`}><Marked text={u.weak} query={q} /></p>
                {hidden ? <button type="button" className={s.reveal} onClick={() => setOpen(new Set(open).add(u.id))}>Show the strong word<span className="sr"> for {u.weak}</span></button>
                  : <h2 className={s.strong}><Marked text={u.strong} query={q} /></h2>}
                {!hidden && <p className={s.also}>also {u.alternatives.join(", ")}</p>}
              </div>
              {!hidden && <span style={{ display: "flex" }}><SayButton text={u.strong} /><SaveButton id={u.id} what={u.strong} /></span>}
              <p className={s.swap}>{hidden ? u.sentence : <Swapped u={u} />}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
/** The sentence with the strong word in place. The article changes with it when it has to: a very old → an ancient. */
function Swapped({ u }: { u: Upgrade }) {
  const i = u.sentence.toLowerCase().indexOf(u.weak.toLowerCase());
  let before = u.sentence.slice(0, i);
  before = before.replace(/\b(a|an)(\s+)$/i, (_, a: string, gap: string) => { const need = articleFor(u.strong); return (/^A/.test(a) ? need[0]!.toUpperCase() + need.slice(1) : need) + gap; });
  const strong = i === 0 ? u.strong[0]!.toUpperCase() + u.strong.slice(1) : u.strong;
  return <>{before}<mark className={c.mark}>{strong}</mark>{u.sentence.slice(i + u.weak.length)}</>;
}
