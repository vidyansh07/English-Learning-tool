import { count, plural } from "@/components/progress/numbers";
import { RankClimb } from "@/components/progress/RankClimb";
import { LinkButton } from "@/components/ui";
import { RANKS } from "@/engine/rating";
import s from "./play.module.css";

export function RankCorner({ rating, held, wins }: { rating: number; held: number; wins: number }) {
  const next = RANKS[held + 1], open = Boolean(next && rating >= next.min);
  return (
    <section className={s.ranks} aria-labelledby="ranks">
      <div className={s.ranksText}>
        <h2 id="ranks">{!next ? "You hold every rank" : open ? `Challenge open: become a ${next.name}` : `Next rank: ${next.name}`}</h2>
        <p>{!next ? RANKS[held]!.line : open ? `${next.line} Win one boss round to plant the flag: hard questions, three hearts, no hints.` : `Reach a rating of ${count(next.min)}, then win one boss round. You are at ${count(rating)}, so ${plural(next.min - rating, "point")} to go.`}</p>
        <div className="row-wrap">{open && <LinkButton href={`/play/boss?rank=${held + 1}`} colour="bottlebrush" size="big" icon="shield">Face the boss</LinkButton>}<LinkButton href="/play/boss" colour="quiet" size={open ? "big" : undefined} icon={open ? undefined : "shield"}>{open ? "Practise first" : "Meet a boss client"}</LinkButton></div>
        <p className="small muted">{wins ? `Boss clients won over: ${wins}.` : "No boss client won over yet."}</p>
      </div>
      <RankClimb rating={rating} held={held} className={s.climb} />
    </section>
  );
}
