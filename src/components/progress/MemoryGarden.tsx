/** Memory as a garden: seeds in the shed, sprouts, saplings, trees. The bed is wider where more is growing. */
import { Growth, STRENGTH } from "@/components/library/Growth";
import { LinkButton } from "@/components/ui";
import { reviewsLeft } from "@/components/home/agenda";
import { dayOf } from "@/engine/days";
import { dueCount, REVIEW_MAX } from "@/engine/stuck";
import { dayTotal } from "@/store/state";
import type { State } from "@/store/state";
import { memory } from "./facts";
import { count, percent, plural } from "./numbers";
import s from "./garden.module.css";

const BEDS = ["learning", "growing", "locked"] as const;
export function MemoryGarden({ data, now }: { data: State; now: number }) {
  const m = memory(data), total = m.learning + m.growing + m.locked, due = dueCount(data, now), left = reviewsLeft(data, now);
  const line = left ? `${due > left ? `${plural(left, "item")} to refresh today. The rest can wait.` : `${plural(left, "item")} will fade soon. Now is the best moment to see ${left === 1 ? "it" : "them"} again.`}`
    : due && dayTotal(data, dayOf(now)).reviews >= REVIEW_MAX ? "You refreshed enough for today. The rest can wait until tomorrow." : "Nothing is about to fade. Learn something new today.";
  return (
    <section className={s.garden} aria-labelledby="memory">
      <div className={s.text}>
        <h2 id="memory">{m.locked ? `${plural(m.locked, "item is", "items are")} locked into your memory` : m.growing ? `${plural(m.growing, "item is", "items are")} growing roots` : "Your first seeds are in the ground"}</h2>
        <p>{line}</p>
        <LinkButton href={left ? "/play/review?from=/progress" : "/play/daily?from=/progress"} colour="gum">{left ? "Water them: short review" : "Plant new words"}</LinkButton>
      </div>
      <div className={s.beds} role="img" aria-label={BEDS.map((k) => `${STRENGTH[k].label}: ${m[k]}`).join(", ")}>
        {BEDS.map((k) => m[k] > 0 && <span key={k} data-k={k} style={{ flexGrow: m[k] }}>{Array.from({ length: Math.min(9, Math.max(1, Math.round((m[k] / total) * 11))) }, (_, i) => <Growth key={i} level={k} size={44} />)}</span>)}
      </div>
      <dl className={s.key}>
        {BEDS.map((k) => <div key={k} data-k={k}><dt>{STRENGTH[k].label}</dt><dd>{count(m[k])}</dd><p>{total ? percent(m[k] / total) : "0%"}. {STRENGTH[k].line}</p></div>)}
        <div data-k="new"><dt>Still new</dt><dd>{count(m.fresh)}</dd><p>Library entries you have not met. So far you met {count(m.met)}.</p></div>
      </dl>
    </section>
  );
}
