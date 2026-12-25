"use client";
import { useMemo, useState } from "react";
import { mainWeak } from "@/engine/stuck";
import { Button, Card, Chip, Icon, LinkButton } from "@/components/ui";
import { SKILL_INFO } from "@/engine/rating";
import { fixHref, tagStats } from "@/engine/stuck";
import type { State } from "@/store/state";
import { Head } from "./Head";
import s from "./progress.module.css";

/** Eight fit beside the skills on a laptop; a phone shows five of them (see the CSS). */
const FIRST = 8;
export function Stuck({ data, now }: { data: State; now: number }) {
  const [all, setAll] = useState(false), main = useMemo(() => mainWeak(data, now), [data, now]);
  // The point that Today names comes first, then the rest, worst first.
  const list = useMemo(() => tagStats(data, now).filter((t) => t.seen >= 3 || t.tag === main?.tag).sort((a, b) => Number(b.tag === main?.tag) - Number(a.tag === main?.tag) || a.accuracy - b.accuracy || b.seen - a.seen), [data, now, main]);
  const weak = list.some((t) => t.accuracy < 0.7), shown = all ? list : list.slice(0, FIRST);
  return (
    <Card>
      <Head title={main ? `You get stuck most on ${SKILL_INFO[main.skill].block}` : list.length && !weak ? "Nothing has you stuck right now" : "Where you get stuck"}>{list.length ? "Your last ten answers on each point, from the last three weeks." : "Answer a few more questions. A point shows up here after three answers on it."}</Head>
      <ul className={s.stuck} data-all={all || undefined}>
        {shown.map((t) => {
          const first = t.tag === main?.tag;
          return (
            <li key={t.tag}>
              <div className="grow">{first && <Chip colour="bottlebrush" icon="target" className={s.here}>Fix this first</Chip>}<strong>{t.label.charAt(0).toUpperCase() + t.label.slice(1)}</strong><span className={s.dots}><span className={s.row} aria-hidden>{Array.from({ length: t.seen }, (_, i) => <i key={i} data-right={i < t.right || undefined} />)}</span><span className="num">{t.right} of {t.seen} right</span></span></div>
              {first || t.accuracy < 0.9 ? <LinkButton href={`${fixHref(t.tag)}&from=/progress`} size="small" colour={first || t.accuracy < 0.7 ? "bottlebrush" : "quiet"}>Fix<span className="sr"> {t.label}</span></LinkButton> : <span className={s.fine}><Icon name="check" size={20} />Fine</span>}
            </li>
          );
        })}
      </ul>
      {list.length > 5 && <Button colour="plain" onClick={() => setAll(!all)} style={{ marginTop: 6 }}>{all ? "Show only the hardest" : `Show all ${list.length} points`}</Button>}
    </Card>
  );
}
