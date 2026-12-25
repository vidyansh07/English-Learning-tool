import { LinkButton } from "@/components/ui";
import type { Skill } from "@/content/schema";
import { RANKS, SKILL_INFO } from "@/engine/rating";
import { count, plural } from "./numbers";
import { RankClimb } from "./RankClimb";
import s from "./progress.module.css";

export function RankHero({ rating, held, start, train }: { rating: number; held: number; /** The rating at the start. */ start: number; train: Skill }) {
  const rank = RANKS[held]!, next = RANKS[held + 1], open = Boolean(next && rating >= next.min);
  return (
    <section className={s.hero} aria-labelledby="rank">
      <div className={s.heroText}>
        <p className={s.rating}><strong>{count(rating)}</strong> rating</p>
        <h2 id="rank">You are a {rank.name}</h2>
        <p>{open ? `You reached ${count(next!.min)}. Win one boss round to become ${/^[AEIOU]/.test(next!.name) ? "an" : "a"} ${next!.name}: hard questions, three hearts, no hints.` : next ? `${rating === start ? "This is your start." : `You started at ${count(start)}.`} At ${count(next.min)} you can play for the next rank, ${next.name}: ${plural(next.min - rating, "point")} to go. The rating is the average of your eight skills.` : rank.line}</p>
        {open ? <LinkButton href={`/play/boss?rank=${held + 1}`} colour="bottlebrush" icon="shield">Face the boss</LinkButton> : next && <LinkButton href={`/play/skill?skill=${train}&from=/progress`} colour="quiet" icon="target">Train {SKILL_INFO[train].block}</LinkButton>}
      </div>
      <RankClimb rating={rating} held={held} />
    </section>
  );
}
