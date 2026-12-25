"use client";
/** Hard terms beside their plain meaning. Cover the meanings to test yourself. */
import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import { CoachSays } from "@/components/art/CoachSays";
import { Button, ChipButton, Empty, Icon } from "@/components/ui";
import type { JargonEntry } from "@/content/schema";
import { Count, Find, useUrlState } from "./bits";
import { termNames } from "./entries";
import { AREAS } from "./jargon";
import { Marked } from "./Marked";
import x from "./extras.module.css";
import s from "./jargon.module.css";

export type JargonItem = Pick<JargonEntry, "id" | "term" | "category" | "hindi" | "plain">;
export function JargonBrowser({ items }: { items: JargonItem[] }) {
  const [f, update, address] = useUrlState({ area: "ai", q: "" }), q = useDeferredValue(f.q.trim().toLowerCase());
  const [covered, setCovered] = useState(false), [open, setOpen] = useState<Set<string>>(new Set());
  const groups = useMemo(() => AREAS.map((a) => ({ ...a, items: items.filter((j) => j.category === a.id && (q ? `${j.term} ${j.plain} ${j.hindi}`.toLowerCase().includes(q) : !f.area || f.area === a.id)) })).filter((g) => g.items.length), [items, q, f.area]);
  const n = groups.reduce((t, g) => t + g.items.length, 0);
  return (
    <div className="stack">
      {address}
      <CoachSays coach="wombat" mood="happy"><p>Did the client ask what a word means? Dig for a simpler one.</p></CoachSays>
      <Find label="Find a term" placeholder="Find a term, like churn or API" value={f.q} onChange={(v) => update({ q: v })} />
      <div className={s.areas} role="group" aria-label="Area">
        {AREAS.map((a) => <ChipButton key={a.id} on={!q && f.area === a.id} onClick={() => update({ area: a.id, q: "" })}>{a.title}</ChipButton>)}
        <ChipButton on={!q && !f.area} onClick={() => update({ area: "", q: "" })}>All areas</ChipButton>
      </div>
      <div className={x.test}><Count>{n === 1 ? "1 term" : `${n} terms`}</Count><ChipButton on={covered} onClick={() => { setCovered(!covered); setOpen(new Set()); }}>Cover the meanings</ChipButton></div>
      {covered && <p className="muted">Explain each term aloud, then tap to check yourself.</p>}
      {!n && <Empty title="That term is not here yet" action={<Button colour="quiet" onClick={() => update({ area: "", q: "" })}>Show every term</Button>}>Try the short form, like SEO, or one word of the meaning.</Empty>}
      {groups.map((g) => (
        <section key={g.id} aria-labelledby={`area-${g.id}`}>
          <h2 id={`area-${g.id}`}>{g.title}</h2>
          <p className="muted">{g.line}</p>
          <ul className={s.terms}>
            {g.items.map((j) => {
              const [short, long] = termNames(j.term), hidden = covered && !open.has(j.id);
              return (
                <li key={j.id} className={s.term}>
                  <Link href={`/jargon/${j.id}`} prefetch={false}><strong><Marked text={short!} query={q} /></strong>{long && <small><Marked text={long} query={q} /></small>}</Link>
                  {hidden ? <button type="button" className={x.reveal} onClick={() => setOpen(new Set(open).add(j.id))}>Show the meaning<span className="sr"> of {short}</span></button> : <p><Marked text={j.plain} query={q} /></p>}
                  <Icon name="chevron" size={20} />
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
