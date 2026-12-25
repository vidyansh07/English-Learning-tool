"use client";
/** On a rule page: your last answers as ten dots, plus a few questions to try right here. */
import { useMemo, useState } from "react";
import { Button, LinkButton, Skeleton } from "@/components/ui";
import type { GrammarRule } from "@/content/schema";
import { makersFrom } from "@/engine/makers";
import { PASS } from "@/engine/types";
import { fixHref } from "@/engine/stuck";
import { useReady, useStore } from "@/store/store";
import { Practice } from "./Practice";
import s from "./grammar.module.css";

export function RuleScore({ id }: { id: string }) {
  const ready = useReady(), attempts = useStore((st) => st.attempts);
  const last = useMemo(() => attempts.filter((a) => a.tag === id && a.kind !== "talk" && a.kind !== "game").slice(-10), [attempts, id]);
  if (!ready) return <Skeleton h={44} />;
  const right = last.filter((a) => a.score >= PASS).length;
  if (!last.length) return <p className="muted">You have not tried this rule yet.</p>;
  return (
    <div className={s.score}>
      <ol className={s.dots} aria-hidden="true">{last.map((a) => <li key={a.id} data-ok={a.score >= PASS} />)}</ol>
      <p><strong>{right} of your last {last.length}</strong> right</p>
    </div>
  );
}
export function TryRule({ rule }: { rule: GrammarRule }) {
  const [on, setOn] = useState(false);
  const makers = useMemo(() => makersFrom({ grammar: [rule] }), [rule]);
  return (
    <section className={s.tryIt} data-on={on} id="try" aria-labelledby="try-title">
      <h2 id="try-title">Try it</h2>
      {on ? <Practice makers={makers} count={5} onClose={() => setOn(false)} more={{ href: fixHref(rule.id), label: "Keep practising" }} />
        : <><p>Five quick questions on this rule only. You see the reason after each one.</p><RuleScore id={rule.id} /><div className={s.tryButtons}><Button size="big" onClick={() => setOn(true)}>Start</Button><LinkButton href={fixHref(rule.id)} colour="quiet">Open the full round</LinkButton></div></>}
    </section>
  );
}
