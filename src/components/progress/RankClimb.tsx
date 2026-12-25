/** The six ranks as flags on a hill, with Roo where the learner stands. Used in the arcade and on the scorecard. */
import { Animal } from "@/components/art/Animal";
import { Icon } from "@/components/ui";
import { RANKS, rankProgress } from "@/engine/rating";
import { count } from "./numbers";
import s from "./rank.module.css";

/** Points on the hill, in percent of the box. The curve below goes through all of them. */
const FLAGS = [[7, 82], [24, 73], [41, 61], [58, 47], [74, 34], [90, 22]] as const;
const HILL = "M0 100C2 90 4 84 7 82S18 77 24 73S35 66 41 61S52 52 58 47S68 39 74 34S84 25 90 22S97 19 100 18V100H0Z";
export function RankClimb({ rating, held, className }: { rating: number; held: number; className?: string }) {
  const from = FLAGS[held]!, to = FLAGS[held + 1], ready = Boolean(to && rating >= RANKS[held + 1]!.min);
  // Roo stops just before a flag that is not won yet: the rating opens the gate, the boss round gives the flag.
  const t = to ? 0.16 + rankProgress(rating, held) * 0.56 : 0, x = to ? from[0] + (to[0] - from[0]) * t : from[0], y = to ? from[1] + (to[1] - from[1]) * t : from[1];
  return (
    <div className={`${s.climb} ${className ?? ""}`}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={s.hill} aria-hidden><path d={HILL} /></svg>
      <ol>
        {RANKS.map((r) => { const state = r.index <= held ? "won" : r.index === held + 1 ? (ready ? "open" : "next") : "later"; return (
          <li key={r.index} className={s.flag} data-state={state} style={{ left: `${FLAGS[r.index]![0]}%`, top: `${FLAGS[r.index]![1]}%` }}>
            <span className={s.pole} aria-hidden><span className={s.cloth}>{state === "won" ? <Icon name="check" size={15} /> : state === "open" ? <Icon name="bolt" size={15} /> : null}</span></span>
            <span className={s.name}><strong>{r.name}</strong><span className="num">{r.min ? count(r.min) : "Start"}</span></span>
            <span className="sr">{state === "won" ? "won" : state === "open" ? "challenge open" : "not won yet"}</span>
          </li>
        ); })}
      </ol>
      <span className={s.roo} style={{ left: `${x}%`, top: `${y}%` }}><Animal name="kangaroo" mood={ready ? "wow" : "happy"} size={64} title={`You are here: rating ${rating}`} /></span>
    </div>
  );
}
