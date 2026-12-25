"use client";
/** Choose what to learn by heart: scripts that are due, your own scripts, then the library by moment. */
import Link from "next/link";
import { useMemo, useState } from "react";
import { CoachSays } from "@/components/art/CoachSays";
import { ChipButton, Icon, LinkButton, Notice } from "@/components/ui";
import { STAGES, type Blueprint, type Stage } from "@/content/schema";
import { fillSlots } from "@/content/slots";
import { useFacts } from "@/lib/useFacts";
import { useData, useNow } from "@/store/store";
import { inDaysText, lockState, STAGE_NAMES, type LockState } from "./schedule";
import m from "./memory.module.css";
import { buildScript, lookOf } from "./script";

export const myTitle = (b: Blueprint) => `${b.title} (my words)`;
/** Written messages are read, not spoken, so they are not offered for learning by heart. */
export const spokenOnly = (list: Blueprint[]) => list.filter((b) => b.channel !== "email" && b.channel !== "whatsapp");

export function Picker({ list, base, missing }: { list: Blueprint[]; /** This page's address without parameters. */ base: string; /** The address named a script that does not exist. */ missing?: boolean }) {
  const data = useData(), profile = useFacts(), now = useNow();
  const [stage, setStage] = useState<Stage>("intro"), [all, setAll] = useState(false);
  const rows = useMemo(() => {
    const byId = new Map(list.map((b) => [b.id, b]));
    const mine = Object.entries(data.scripts).filter(([id, x]) => byId.has(id) && x.text.trim()).map(([id]) => { const b = byId.get(id)!; return { key: `mine:${id}`, b, title: myTitle(b) }; });
    const rest = spokenOnly(list).map((b) => ({ key: b.id, b, title: b.title }));
    return { mine, rest, due: [...mine, ...rest].map((r) => ({ ...r, st: lockState(data, r.key, r.title, now) })).filter((r) => r.st.times > 0).sort((a, b) => a.st.inDays - b.st.inDays) };
  }, [list, data, now]);
  const due = rows.due.filter((r) => r.st.due), hero = list.find((b) => b.id === "b-intro-thirty-seconds") ?? list[0]!;
  const heroMine = data.scripts[hero.id]?.text.trim(), inStage = rows.rest.filter((r) => r.b.stage === stage);
  const demo = useMemo(() => { const s = buildScript(heroMine || fillSlots(hero.script, profile), hero.powerWords); return { s, words: s.chunks[0]!.slice(0, 26) }; }, [hero, heroMine, profile]);
  const href = (key: string) => `${base}?id=${encodeURIComponent(key)}`;
  return (
    <div className="stack-l" style={{ paddingBottom: 24 }}>
      <CoachSays coach="kooka" mood="happy"><p>Pick a script. I hide the words, a few at a time, until it lives in your head.</p></CoachSays>
      {missing && <Notice>That script is not here any more. Choose another one.</Notice>}
      {due.length > 0 && <section className="stack-s"><h2>Ready to repeat</h2><ul className={m.rows}>{due.slice(0, 4).map((r) => <Row key={r.key} href={href(r.key)} b={r.b} title={r.title} st={r.st} due />)}</ul></section>}
      <Link href={href(heroMine ? `mine:${hero.id}` : hero.id)} className={m.hero}>
        <span className={m.heroTop}><strong>Start here: your 30-second introduction</strong><Icon name="arrow" /></span>
        <span className={m.heroText} aria-hidden="true">{demo.words.map((w) => <span key={w.i}>{w.pre}{lookOf(demo.s, w, 3) === "gap" ? <span className={m.heroGap}>{w.core}</span> : w.core}{w.post} </span>)}</span>
      </Link>
      <section className="stack-s">
        <div className="between"><h2>In your own words</h2>{rows.mine.length > 0 && <LinkButton href="/my-story?tab=scripts" colour="plain" size="small">Edit</LinkButton>}</div>
        {rows.mine.length ? <ul className={m.rows}>{rows.mine.map((r) => <Row key={r.key} href={href(r.key)} b={r.b} title={r.b.title} st={lockState(data, r.key, r.title, now)} />)}</ul>
          : <p className="muted">Scripts that you edit in My Story appear here. <Link href="/my-story?tab=scripts">Write your first one</Link></p>}
      </section>
      <section className="stack">
        <h2>Every script</h2>
        <div className={m.scroller} role="group" aria-label="Moment in the talk">{STAGES.map((x) => <ChipButton key={x} on={x === stage} onClick={() => { setStage(x); setAll(false); }}>{STAGE_NAMES[x]}</ChipButton>)}</div>
        <ul className={m.rows}>{inStage.slice(0, all ? undefined : 6).map((r) => <Row key={r.key} href={href(r.key)} b={r.b} title={r.title} st={lockState(data, r.key, r.title, now)} />)}</ul>
        {!all && inStage.length > 6 && <button type="button" className={m.moreRows} onClick={() => setAll(true)}>Show {inStage.length - 6} more<Icon name="down" /></button>}
      </section>
    </div>
  );
}

function Row({ href, b, title, st, due }: { href: string; b: Blueprint; title: string; st: LockState; due?: boolean }) {
  return (
    <li><Link href={href} className={m.row}>
      <span className={`${m.secs} num`} data-due={due || undefined}><strong>{b.seconds}</strong>sec</span>
      <span className="grow"><strong className={m.rowTitle}>{title}</strong><span className="muted small">{st.times ? (st.due ? "Say it today, before it fades" : `Said on ${st.times} ${st.times === 1 ? "day" : "days"}. Next visit ${inDaysText(st.inDays)}`) : b.goal}</span></span>
      {st.times > 0 && <Icon name="lock" size={20} style={{ color: st.due ? "var(--wattle-deep)" : "var(--gum)" }} />}
    </Link></li>
  );
}
