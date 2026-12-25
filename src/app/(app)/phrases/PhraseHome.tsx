"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CoachSays } from "@/components/art/CoachSays";
import { Bar, Empty, Field, Icon, Notice, PageHead, SaveButton, SayButton, Skeleton } from "@/components/ui";
import { loadPack } from "@/content/load";
import type { Phrase } from "@/content/schema";
import { useSoundStats } from "@/components/accent/SoundProgress";
import { tint } from "@/components/accent/sounds";
import { STAGE_INFO, type StageInfo } from "./stages";
import s from "./phrases.module.css";

interface StageCard extends StageInfo { count: number; sample: string }
const PARTS = [{ id: "call", title: "On the call" }, { id: "after", title: "After the call" }, { id: "bigger", title: "To a bigger audience" }] as const;

export function PhraseHome({ stages, total }: { stages: StageCard[]; total: number }) {
  const [find, setFind] = useState(""), [all, setAll] = useState<Phrase[] | null>(null), [failed, setFailed] = useState(false), stats = useSoundStats();
  const q = find.trim().toLowerCase();
  useEffect(() => { if (!q || all) return; let on = true; loadPack("phrases").then((p) => { if (on) { setAll(p); setFailed(false); } }, () => { if (on) setFailed(true); }); return () => { on = false; }; }, [q, all]);
  const hits = useMemo(() => { if (!all || !q) return []; const words = q.split(/\s+/); return all.filter((p) => { const hay = `${p.text} ${p.hindi} ${p.insteadOf}`.toLowerCase(); return words.every((w) => hay.includes(w)); }); }, [all, q]);
  return (
    <div className="stack-l">
      <div>
        <PageHead title="Client phrases" />
        <CoachSays coach="kooka" size={84}><p>One client, from hello to yes. Pick the moment you are getting ready for, and take the exact words with you.</p></CoachSays>
      </div>
      <Field label={`Search all ${total} phrases`} type="search" placeholder="price, deadline, thank you…" value={find} onChange={(e) => setFind(e.target.value)} hint={q ? undefined : "In English or in Hindi."} />
      {q ? (
        <section aria-label="Search results" aria-live="polite" className="stack">
          {failed ? <Notice>The phrases did not load. Check your connection and type again.</Notice> : !all ? <Skeleton h={200} /> : <>
            <p className="muted">{hits.length === 0 ? "" : hits.length > 40 ? `${hits.length} phrases. Here are the first 40.` : `${hits.length} ${hits.length === 1 ? "phrase" : "phrases"}`}</p>
            {hits.length === 0 && <Empty title={`Nothing for “${find.trim()}”`}>Try one simple word, such as “price” or “help”.</Empty>}
            <ul className={s.hits}>{hits.slice(0, 40).map((p) => <li key={p.id}><Link href={`/phrases/${p.stage}#${p.id}`} className={s.hit}><strong>{p.text}</strong><span className="muted small">{STAGE_INFO.find((x) => x.id === p.stage)?.title}</span></Link><SayButton text={p.text} /><SaveButton id={p.id} what="phrase" /></li>)}</ul>
          </>}
        </section>
      ) : PARTS.map((part) => (
        <section key={part.id} className="stack" aria-labelledby={`part-${part.id}`}>
          <h2 id={`part-${part.id}`}>{part.title}</h2>
          <ol className={s.talk}>
            {stages.filter((x) => x.part === part.id).map((x) => {
              const stat = stats?.get(`stage:${x.id}`);
              return (
                <li key={x.id} style={tint(x.colour)}>
                  <Link href={`/phrases/${x.id}`} className={s.moment}>
                    <span className={s.name}><strong>{x.title}</strong><span>{x.line}</span></span>
                    <span className={s.speech}>{x.sample}</span>
                    <span className={s.meta}>{stat ? <><span className={s.bar}><Bar value={stat.right} max={10} colour={x.colour} label={`${x.title}: ${stat.right} of your last ${stat.seen} right`} /></span><span className="num">{stat.right}/{stat.seen}</span></> : <span>{x.count} phrases</span>}<Icon name="chevron" size={20} /></span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
