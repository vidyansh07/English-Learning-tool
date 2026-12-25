"use client";
/** Every badge as a gumnut on a twig: one twig for each thing you can grow. */
import { useMemo, useState } from "react";
import { Bar, Button, Icon, PageHead, Sheet, Skeleton } from "@/components/ui";
import { BADGES, badgeStats, type Badge, type BadgeStats } from "@/engine/rewards";
import { useData, useNow, useReady } from "@/store/store";
import { count } from "./numbers";
import s from "./badges.module.css";

const TWIGS: Record<string, string> = { streak: "Days in a row", items: "Questions answered", locked: "Items locked in memory", talks: "Speaking tasks", minutes: "Minutes aloud", clean: "Talks without fillers", talkscore: "Best talk score", units: "Units finished", stars: "Lesson stars", bosses: "Boss clients won over", combo: "Right answers in a row", games: "Games tried", rank: "Ranks", exam: "Speaking tests", examscore: "Best test score", saved: "Words and phrases saved", xp: "XP earned" };
const twigOf = (b: Badge) => b.id.replace(/-\d+$/, "");
const GROUPS = [...new Set(BADGES.map(twigOf))].map((id) => ({ id, title: TWIGS[id] ?? id, list: BADGES.filter((b) => twigOf(b) === id) }));

export function Badges() {
  return useReady() ? <Shelf /> : <div className="stack" aria-busy="true"><Skeleton h={90} /><Skeleton h={220} /><Skeleton h={420} /></div>;
}
function Shelf() {
  const data = useData(), now = useNow(), stats = useMemo(() => badgeStats(data, now), [data, now]), [open, setOpen] = useState<Badge | null>(null);
  // The store hands a badge over with the next answer, so count one as won as soon as the number is reached.
  const won = (b: Badge) => b.id in data.badges || b.value(stats) >= b.goal, n = BADGES.filter(won).length;
  // One from each twig, or three nearly finished badges could all say the same thing.
  const near = GROUPS.flatMap((g) => g.list.find((b) => !won(b)) ?? []).map((b) => ({ b, p: b.value(stats) / b.goal })).sort((a, b) => b.p - a.p).slice(0, 3);
  return (
    <>
      <PageHead title={n === BADGES.length ? "Every badge is yours" : `${n} of ${BADGES.length} badges`} back={{ href: "/progress", label: "Progress" }}>Badges come from your own numbers. Tap one to see how to get it.</PageHead>
      {near.length > 0 && <section className={s.near} aria-labelledby="near"><h2 id="near">Closest to you</h2><ul>{near.map(({ b }) => <li key={b.id}><Nut b={b} won={false} size={60} /><div className="grow"><strong>{b.title}</strong><p className="small">{b.how}</p><Bar value={b.value(stats)} max={b.goal} colour="wattle" label={`${count(b.value(stats))} of ${count(b.goal)}`} /></div><span className="num small">{count(Math.floor(b.value(stats)))} of {count(b.goal)}</span></li>)}</ul></section>}
      <div className={s.twigs}>
        {GROUPS.map((g) => (
          <section key={g.id} aria-labelledby={`t-${g.id}`}>
            <div className={s.head}><h2 id={`t-${g.id}`}>{g.title}</h2><span className="num">{count(Math.floor(g.list[0]!.value(stats)))}</span></div>
            <ul className={s.twig}>{g.list.map((b) => <li key={b.id}><button type="button" onClick={() => setOpen(b)}><Nut b={b} won={won(b)} /><span className={won(b) ? s.name : s.later}>{b.title}</span><span className="sr">{won(b) ? "Won" : "Not won yet"}</span></button></li>)}</ul>
          </section>
        ))}
      </div>
      <Sheet open={Boolean(open)} onClose={() => setOpen(null)} label={open?.title ?? "Badge"}>{open && <About b={open} stats={stats} at={data.badges[open.id]} onClose={() => setOpen(null)} />}</Sheet>
    </>
  );
}
function Nut({ b, won, size = 56 }: { b: Badge; won: boolean; size?: number }) {
  return <span className={s.nut} data-won={won || undefined} style={{ width: size, height: size }} aria-hidden>{won ? <Icon name={b.icon} size={size * 0.5} /> : b.id.startsWith("rank") ? <Icon name="medal" size={size * 0.44} /> : <span className={s.goal} style={{ fontSize: size * 0.33 }}>{b.goal >= 1000 ? `${b.goal / 1000}k` : b.goal}</span>}</span>;
}
function About({ b, stats, at, onClose }: { b: Badge; stats: BadgeStats; at?: number; onClose: () => void }) {
  const v = Math.min(b.goal, Math.floor(b.value(stats))), got = at !== undefined || v >= b.goal;
  return (
    <div className={s.about}>
      <Nut b={b} won={got} size={112} />
      <h2>{b.title}</h2><p>{b.how}.</p>
      {got ? <p className="muted">{at === undefined ? "This one is yours." : `Won on ${new Date(at).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" })}.`}</p> : <div style={{ width: "100%" }}><Bar value={v} max={b.goal} colour="wattle" label={`${count(v)} of ${count(b.goal)}`} /><p className="muted num" style={{ marginTop: 8 }}>{count(v)} of {count(b.goal)}</p></div>}
      <Button wide onClick={onClose}>Close</Button>
    </div>
  );
}
