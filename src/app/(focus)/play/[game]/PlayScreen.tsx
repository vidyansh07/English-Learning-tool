"use client";
/** Opens any game by its id: question rounds, custom games and the special rounds (daily, review, fix, skill). */
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { fairSession } from "@/components/exercise/fair";
import { Loading, LoadProblem, NoQuestions, useRounds } from "@/components/exercise/round";
import { SessionPlayer } from "@/components/exercise/SessionPlayer";
import { GameIntro, GameTop } from "@/components/games/GameFrame";
import { CUSTOM_GAMES } from "@/components/games/registry";
import { Notice } from "@/components/ui";
import { gameById, type Game } from "@/engine/games";
import type { Exercise } from "@/engine/types";
import { useMakers } from "@/lib/useMakers";
import { useReady, useSettings, useStore } from "@/store/store";
import { FixRound } from "./FixRound";
import { ReviewRound } from "./ReviewRound";
import { DAILY_COUNT, gameRound, safePath, skillGame, SPECIAL } from "./recipes";

export function PlayScreen({ id }: { id: string }) {
  const search = useSearchParams(), ready = useReady();
  const params = useMemo(() => Object.fromEntries(search.entries()), [search]);
  const back = safePath(params.from);
  // A new link to the same game (another tag, another stage) starts a new round.
  const key = `${id}?${search}`;
  if (!ready) return <Loading />;
  const Custom = CUSTOM_GAMES[id];
  if (Custom) return <Custom key={key} params={params} exitHref={back ?? "/play"} />;
  if (id === "daily") return <Daily key={key} exitHref={back ?? "/"} />;
  if (id === "review") return <ReviewRound key={key} exitHref={back ?? "/"} />;
  if (id === "fix") return <FixRound key={key} tag={params.tag} exitHref={back ?? "/"} />;
  if (id === "skill") return <SkillRound key={key} skill={params.skill} exitHref={back ?? "/play"} />;
  return <QueueGame key={key} game={gameById(id)!} tag={params.tag} skill={params.skill} exitHref={back ?? "/play"} />;
}

function QueueGame({ game, tag, skill, exitHref }: { game: Game; tag?: string; skill?: string; exitHref: string }) {
  const { makers, error, retry } = useMakers(), { timers } = useSettings();
  const [on, setOn] = useState(false);
  const { n, round, again } = useRounds(makers, (m) => gameRound(m, game, tag, skill));
  const label = useStore((st) => (tag ? st.tagNames[tag] : undefined)) ?? round?.list[0]?.tagLabel;
  if (error) return <LoadProblem title={game.title} exitHref={exitHref} retry={retry} />;
  if (round && !round.list.length) return <NoQuestions title={game.title} exitHref={exitHref} />;
  if (on && round) return <SessionPlayer key={n} game={game.id} title={game.title} exercises={round.list} clock={game.clock} lives={game.lives} retry={!game.lives} exitHref={exitHref} onAgain={again} />;
  return (
    <>
      <GameTop title={game.title} exitHref={exitHref} />
      <GameIntro game={game} onStart={() => setOn(true)} disabled={!round} startLabel={round ? "Start" : "Getting your questions…"}>
        {round && tag && round.narrowed && label && <Notice colour="wattle" icon="target">This round is only about {label}.</Notice>}
        {round && !round.narrowed && <Notice colour="reef">There are too few questions on that topic here, so this is the usual mix.</Notice>}
        {game.clock && !timers && <Notice colour="reef" icon="clock">Timers are off in your settings, so take your time.</Notice>}
      </GameIntro>
    </>
  );
}
function SkillRound({ skill, exitHref }: { skill?: string; exitHref: string }) {
  const [game] = useState(() => skillGame(skill, useStore.getState().ratings));
  return <QueueGame game={game} exitHref={exitHref} />;
}
function Daily({ exitHref }: { exitHref: string }) {
  const { makers, error, retry } = useMakers(), { dailyMinutes } = useSettings();
  const { n, round, again } = useRounds<Exercise[]>(makers, (m) => fairSession(m, { count: DAILY_COUNT[dailyMinutes] ?? 14 }));
  const { title } = SPECIAL.daily;
  if (error) return <LoadProblem title={title} exitHref={exitHref} retry={retry} />;
  if (!round) return <Loading title={title} exitHref={exitHref} />;
  if (!round.length) return <NoQuestions title={title} exitHref={exitHref} />;
  return <SessionPlayer key={n} game="daily" title={title} exercises={round} exitHref={exitHref} onAgain={again} />;
}
