"use client";
/** What every round needs around the player: loading, load errors, nothing to ask, and a new set for "Play again". */
import { useMemo, useState, type ReactNode } from "react";
import { GameTop } from "@/components/games/GameFrame";
import { Button, Empty, LinkButton, Notice, Skeleton } from "@/components/ui";
import type { Maker } from "@/engine/makers";

export function Loading({ title, exitHref = "/play" }: { title?: string; exitHref?: string }) {
  return <div className="stack" aria-busy="true">{title && <GameTop title={title} exitHref={exitHref} />}<Skeleton h={64} /><Skeleton h={220} /><Skeleton h={150} /><span className="sr" role="status">Loading</span></div>;
}
export function LoadProblem({ title, exitHref, retry }: { title: string; exitHref: string; retry: () => void }) {
  return <div className="stack"><GameTop title={title} exitHref={exitHref} /><Notice colour="bottlebrush">The questions did not load. Check your internet connection, then try again.</Notice><div><Button icon="refresh" onClick={retry}>Try again</Button></div></div>;
}
/** Builds a round once, and a new one for "Play again". */
export function useRounds<T>(makers: Maker[] | null, build: (m: Maker[]) => T): { n: number; round: T | null; again: () => void } {
  const [n, setN] = useState(0);
  // Progress changes with every answer; a round must not change under the learner's hands, so only `n` and the packs rebuild it.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const round = useMemo(() => (makers ? build(makers) : null), [makers, n]);
  return { n, round, again: () => setN((x) => x + 1) };
}
export function NoQuestions({ title, exitHref, children }: { title: string; exitHref: string; children?: ReactNode }) {
  return <><GameTop title={title} exitHref={exitHref} /><Empty title="No questions for this right now" action={<div className="row-wrap" style={{ justifyContent: "center" }}><LinkButton href="/play/daily">Play the daily mix</LinkButton><LinkButton href={exitHref} colour="quiet">Go back</LinkButton></div>}>{children ?? "Your settings may leave out sound or speaking. Another game will work."}</Empty></>;
}
