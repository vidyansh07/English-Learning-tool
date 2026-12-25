"use client";
/** All rules with the learner's own score beside each one. */
import Link from "next/link";
import { useMemo, type ReactNode } from "react";
import { CoachSays } from "@/components/art/CoachSays";
import { Icon, LinkButton, Skeleton } from "@/components/ui";
import type { GrammarRule } from "@/content/schema";
import { fixHref, tagStats, type TagStat } from "@/engine/stuck";
import { useData, useNow, useReady } from "@/store/store";
import { ArticleChecker } from "./ArticleChecker";
import { GROUPS, keepTogether } from "./grammar-groups";
import s from "./grammar.module.css";

export type RuleItem = Pick<GrammarRule, "id" | "title" | "group">;
/** The last ten answers per rule, however long ago they were. */
export function useRuleStats(): Map<string, TagStat> | null {
  const ready = useReady(), data = useData(), now = useNow();
  return useMemo(() => (ready ? new Map(tagStats(data, now, 10, 3650).map((t) => [t.tag, t])) : null), [ready, data, now]);
}
export const stateOf = (t: TagStat | undefined) => (!t ? "new" : t.accuracy >= 0.8 && t.seen >= 4 ? "strong" : t.accuracy < 0.7 && t.seen >= 2 ? "weak" : "open");

export function GrammarHub({ rules }: { rules: RuleItem[] }) {
  const stats = useRuleStats();
  const weakest = stats && rules.map((r) => ({ r, t: stats.get(r.id) })).filter((x) => stateOf(x.t) === "weak").sort((a, b) => a.t!.accuracy - b.t!.accuracy || b.t!.seen - a.t!.seen)[0];
  const next = stats && rules.find((r) => r.group === "articles" && !stats.has(r.id));
  const [first, ...others] = GROUPS.map((g) => ({ ...g, rules: rules.filter((r) => r.group === g.id) })).filter((g) => g.rules.length);
  let line: ReactNode = null;
  if (weakest) line = <><p>You miss this one most: <strong>{weakest.r.title}</strong>. {weakest.t!.right} of your last {weakest.t!.seen} answers were right.</p><Actions><LinkButton href={fixHref(weakest.r.id)} size="small" icon="target">Fix it now</LinkButton><LinkButton href={`/grammar/${weakest.r.id}`} size="small" colour="quiet">Read the rule</LinkButton></Actions></>;
  else if (next) line = <><p>{stats.size ? "Good work so far. Your next small word is waiting:" : "Start with one rule. Five minutes is enough:"} <strong>{next.title}</strong>.</p><Actions><LinkButton href={`/grammar/${next.id}`} size="small">Read the rule</LinkButton></Actions></>;
  else line = <><p>No weak rule right now. Mix them up to keep them fresh.</p><Actions><LinkButton href="/play/article-arena" size="small">Play Article Arena</LinkButton></Actions></>;

  return (
    <div className={s.hub}>
      {stats ? <CoachSays coach="quill" mood={weakest ? "thinking" : "happy"}>{line}</CoachSays> : <Skeleton h={128} />}
      <div className={s.lead}>
        <section className={s.articles} aria-labelledby="articles">
          <div className={s.tiles} aria-hidden="true"><b>a</b><b>an</b><b>the</b><b className={s.none}>–</b></div>
          <h2 id="articles">{first!.title}</h2>
          <p className={s.intro}>{first!.line}</p>
          <Rules rules={first!.rules} stats={stats} numbered />
        </section>
        <div className={s.aside}><ArticleChecker /></div>
      </div>
      <div className={s.groups}>
        {others.map((g) => <section key={g.id} aria-labelledby={g.id}><h2 id={g.id}>{g.title}</h2><p className="muted">{g.line}</p><Rules rules={g.rules} stats={stats} /></section>)}
      </div>
    </div>
  );
}
const Actions = ({ children }: { children: ReactNode }) => <div className="row-wrap" style={{ marginTop: 12, gap: 10 }}>{children}</div>;

function Rules({ rules, stats, numbered }: { rules: RuleItem[]; stats: Map<string, TagStat> | null; numbered?: boolean }) {
  const List = numbered ? "ol" : "ul";
  return (
    <List className={s.rules}>
      {rules.map((r, i) => {
        const t = stats?.get(r.id), state = stateOf(t);
        return (
          <li key={r.id}><Link href={`/grammar/${r.id}`} className={s.rule} data-state={state}>
            <span className={s.badge} aria-hidden="true">{state === "strong" ? <Icon name="check" size={20} /> : numbered ? i + 1 : state === "weak" ? <Icon name="target" size={20} /> : t ? <Icon name="chart" size={20} /> : null}</span>
            <span className="grow"><strong>{keepTogether(r.title)}</strong><small>{!stats ? " " : !t ? "Not tried yet" : `${t.right} of ${t.seen} right${state === "weak" ? ", needs work" : state === "strong" ? ", going well" : ""}`}</small></span>
            <Icon name="chevron" size={20} className={s.go} />
          </Link></li>
        );
      })}
    </List>
  );
}
