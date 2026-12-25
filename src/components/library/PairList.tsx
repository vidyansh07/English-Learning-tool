"use client";
/** Two words people mix up, the difference in one breath, and a few gaps to test it. */
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Button, Empty, SaveButton } from "@/components/ui";
import type { ConfusingPair } from "@/content/schema";
import { makersFrom } from "@/engine/makers";
import { Count, Find, useUrlState } from "./bits";
import { Marked } from "./Marked";
import { Practice } from "./Practice";
import s from "./extras.module.css";

export function PairList({ pairs }: { pairs: ConfusingPair[] }) {
  const [f, update, address] = useUrlState({ q: "" }), q = useDeferredValue(f.q.trim().toLowerCase());
  // One round at a time, so number keys always answer the question you see.
  const [open, setOpen] = useState<string | null>(null);
  const shown = useMemo(() => (q ? pairs.filter((p) => `${p.a} ${p.b} ${p.difference}`.toLowerCase().includes(q)) : pairs), [pairs, q]);
  useHashScroll();
  return (
    <div className="stack">
      {address}
      <Find label="Find a pair" placeholder="Find a word, like profit" value={f.q} onChange={(v) => update({ q: v })} />
      <Count>{shown.length === 1 ? "1 pair" : `${shown.length} pairs`}</Count>
      {!shown.length && <Empty title="That word is not here yet" action={<Button colour="quiet" onClick={() => update({ q: "" })}>Show every pair</Button>}>Try one of the two words on its own.</Empty>}
      <div className={s.pairs}>
        {shown.map((p) => (
          <section key={p.id} id={p.id} className={s.pair} aria-labelledby={`${p.id}-t`}>
            <div className={s.pairHead}><h2 id={`${p.id}-t`} className={s.versus}><span className={s.a}><Marked text={p.a} query={q} /></span><i>or</i><span className={s.b}><Marked text={p.b} query={q} /></span></h2><SaveButton id={p.id} what={`${p.a} or ${p.b}`} /></div>
            <p className={s.difference}>{p.difference}</p>
            <div className={s.pairFoot}>{open === p.id ? <PairRound pair={p} onClose={() => setOpen(null)} /> : <Button size="small" colour="quiet" icon="bolt" onClick={() => setOpen(p.id)} aria-label={`Try it: ${p.a} or ${p.b}`}>Try it</Button>}</div>
          </section>
        ))}
      </div>
    </div>
  );
}
function PairRound({ pair, onClose }: { pair: ConfusingPair; onClose: () => void }) {
  const makers = useMemo(() => makersFrom({ pairs: [pair] }), [pair]);
  return <Practice makers={makers} count={3} onClose={onClose} more={{ href: "/play/twins-apart", label: "Play Twins Apart" }} />;
}
/** After a client-side move the browser does not always scroll to #id, because the list appears later. */
export function useHashScroll() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id) requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }));
  }, []);
}
