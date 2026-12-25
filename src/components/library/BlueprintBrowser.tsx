"use client";
/** The client journey as a road with twelve stops. Open a stop to see what you can say there. */
import Link from "next/link";
import { useEffect, useMemo, useRef } from "react";
import { Button, Icon, SaveButton } from "@/components/ui";
import type { Blueprint } from "@/content/schema";
import { useReady, useStore } from "@/store/store";
import { Select, useUrlState } from "./bits";
import { CHANNEL, DOMAIN, JOURNEY, timeText } from "./journey";
import c from "./common.module.css";
import s from "./blueprints.module.css";

export type BlueprintItem = Pick<Blueprint, "id" | "title" | "stage" | "channel" | "domain" | "seconds" | "goal">;
const CHANNELS = [{ value: "", label: "Where: anywhere" }, ...Object.entries(CHANNEL).map(([value, x]) => ({ value, label: x.label }))];
const DOMAINS = [{ value: "", label: "About: anything" }, ...Object.entries(DOMAIN).map(([value, label]) => ({ value, label }))];
const START = { stage: "intro", channel: "", area: "" };

export function BlueprintBrowser({ items }: { items: BlueprintItem[] }) {
  const [f, update, address] = useUrlState(START), ready = useReady(), talks = useStore((st) => st.talks), scripts = useStore((st) => st.scripts);
  const stop = useRef<HTMLDivElement>(null), moved = useRef(false);
  const list = useMemo(() => items.filter((b) => (!f.channel || b.channel === f.channel) && (!f.area || b.domain === f.area)), [items, f.channel, f.area]);
  const best = useMemo(() => { const m = new Map<string, number>(); for (const t of talks) m.set(t.title, Math.max(t.overall, m.get(t.title) ?? 0)); return m; }, [talks]);
  // On a phone the list above closes, so bring the stop you tapped back to the top of the screen.
  useEffect(() => {
    if (!moved.current || !f.stage || matchMedia("(min-width: 960px)").matches) return;
    stop.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [f.stage]);
  const open = (id: string) => { moved.current = true; update({ stage: f.stage === id && !matchMedia("(min-width: 960px)").matches ? "" : id }); };

  return (
    <div className="stack">
      {address}
      <div className={c.selects}>
        <Select label="Where you say it" value={f.channel} options={CHANNELS} onChange={(v) => update({ channel: v })} />
        <Select label="What it is about" value={f.area} options={DOMAINS} onChange={(v) => update({ area: v })} />
      </div>
      <p className="sr" aria-live="polite">{list.length} blueprints on the road</p>
      <div className={s.road}>
        {JOURNEY.map((j, i) => {
          const here = f.stage === j.id, mine = list.filter((b) => b.stage === j.id);
          return [
            <div key={j.id} ref={here ? stop : undefined} className={s.stop} data-open={here} data-empty={!mine.length}>
              <svg className={s.track} viewBox="0 0 64 100" preserveAspectRatio="none" aria-hidden="true">
                {[s.tar, s.line].map((cls) => <path key={cls} className={cls} d={track(i)} vectorEffect="non-scaling-stroke" />)}
              </svg>
              <h2><button type="button" aria-expanded={here} aria-controls={here ? "stage-list" : undefined} onClick={() => open(j.id)}>
                <span className={s.sign} data-side={i % 2 ? "right" : "left"} aria-hidden="true">{i + 1}</span>
                <span className="grow"><strong>{j.title}</strong><small>{mine.length === 1 ? "1 blueprint" : `${mine.length} blueprints`}</small></span>
                <Icon name="down" size={20} className={s.fold} />
              </button></h2>
            </div>,
            here && (
              <section key={`${j.id}-list`} id="stage-list" className={s.panel} aria-label={j.title}>
                <h2 className={s.panelTitle}>{j.title}</h2>
                <p className={s.panelLine}>{j.line}</p>
                {mine.length ? <ul className={s.list}>{mine.map((b) => (
                  <li key={b.id}>
                    <Link href={`/blueprints/${b.id}`} prefetch={false}>
                      <strong>{b.title}</strong>
                      <span className={s.goal}>{b.goal}</span>
                      <span className={c.facts}><span><Icon name={CHANNEL[b.channel].icon} size={17} />{CHANNEL[b.channel].label}</span><span><Icon name="clock" size={17} />{timeText(b.seconds)}</span>{ready && scripts[b.id] && <span><Icon name="pen" size={17} />Your version</span>}{ready && best.has(b.title) && <span className={s.best}><Icon name="star" size={17} />Best score {best.get(b.title)}</span>}</span>
                    </Link>
                    <SaveButton id={b.id} what={b.title} />
                  </li>
                ))}</ul> : <div className={s.none}><p className="muted">No blueprint for this mix yet.</p><Button size="small" colour="quiet" onClick={() => update({ channel: "", area: "" })}>Clear the filters</Button></div>}
                {JOURNEY[i + 1] && <div className={s.onward}><Button size="small" colour="quiet" iconEnd="arrow" onClick={() => open(JOURNEY[i + 1]!.id)}>Next stop: {JOURNEY[i + 1]!.title.toLowerCase()}</Button></div>}
              </section>
            ),
          ];
        })}
      </div>
    </div>
  );
}
/** One bend of the road: enters and leaves in the middle, swings out to the sign. */
function track(i: number) {
  const x = i % 2 ? 46 : 18;
  if (i === 0) return `M${x} 50 C ${x} 70, 32 80, 32 100`;
  if (i === JOURNEY.length - 1) return `M32 0 C 32 20, ${x} 30, ${x} 50`;
  return `M32 0 C 32 20, ${x} 30, ${x} 50 C ${x} 70, 32 80, 32 100`;
}
