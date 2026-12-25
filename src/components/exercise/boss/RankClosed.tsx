"use client";
import { CoachSays } from "@/components/art/CoachSays";
import { GameTop } from "@/components/games/GameFrame";
import { Bar, Card, LinkButton } from "@/components/ui";
import { overall, rankProgress, RANKS } from "@/engine/rating";
import { useStore } from "@/store/store";
import s from "./boss.module.css";

/** Why this rank challenge cannot start, and what opens it. */
export function RankClosed({ rank, exitHref }: { rank: number; exitHref: string }) {
  const held = useStore((st) => st.rank), rating = overall(useStore((st) => st.ratings)), wanted = RANKS[rank]!, next = RANKS[held + 1];
  const mine = rank <= held, tooFar = rank > held + 1;
  const ready = next && rating >= next.min;
  return (
    <>
      <GameTop title={`${wanted.name} challenge`} exitHref={exitHref} />
      <div className={s.end}>
        <CoachSays coach="roo" mood={mine ? "happy" : "thinking"} size={112}>
          <h2>{mine ? `You already hold ${wanted.name}` : tooFar ? `First win ${next!.name}` : `${wanted.name} opens at ${wanted.min}`}</h2>
          <p style={{ marginTop: 6 }}>{mine ? "Nobody can take it from you. A free boss round keeps you sharp." : tooFar ? `Ranks go one by one. After ${next!.name} you can try for more.` : `Your rating is ${rating}. You need ${wanted.min - rating} more points, and your weakest skill gives the most.`}</p>
        </CoachSays>
        {next && !mine && !ready && <Card className="stack-s"><div className="between num"><strong>{rating}</strong><span className="muted">{next.min} for {next.name}</span></div><Bar value={rankProgress(rating, held)} colour="wattle" label={`Rating ${rating} of ${next.min}`} /></Card>}
        <div className={s.buttons}>
          {mine ? <LinkButton href="/play/boss" size="big" wide>Play a free boss round</LinkButton> : ready ? <LinkButton href={`/play/boss?rank=${held + 1}`} size="big" wide>Start the {next.name} challenge</LinkButton> : <LinkButton href="/play/skill" size="big" wide>Train my weakest skill</LinkButton>}
          <LinkButton href={exitHref} colour="quiet" wide>Go back</LinkButton>
        </div>
      </div>
    </>
  );
}
