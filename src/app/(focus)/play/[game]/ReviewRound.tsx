"use client";
/** The review deck: only items that are due now, oldest first. */
import { useState } from "react";
import { Loading, LoadProblem, useRounds } from "@/components/exercise/round";
import { SessionPlayer } from "@/components/exercise/SessionPlayer";
import { CoachSays } from "@/components/art/CoachSays";
import { GameTop } from "@/components/games/GameFrame";
import { LinkButton } from "@/components/ui";
import { dayOf, daysBetween } from "@/engine/days";
import { dueCount, REVIEW_MAX } from "@/engine/stuck";
import { newSession, useMakers } from "@/lib/useMakers";
import { snapshot, useStore } from "@/store/store";
import { SPECIAL } from "./recipes";

const { title } = SPECIAL.review;
/** "in 12 minutes", "today at 4:30 pm", "tomorrow", "in 5 days". */
export function whenDue(due: number, now: number): string {
  const min = Math.ceil((due - now) / 60e3), days = daysBetween(dayOf(now), dayOf(due));
  if (min < 60) return `in ${min} ${min === 1 ? "minute" : "minutes"}`;
  if (days === 0) return `today at ${new Date(due).toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit" })}`;
  return days === 1 ? "tomorrow" : `in ${days} days`;
}

export function ReviewRound({ exitHref }: { exitHref: string }) {
  const { makers, error, retry } = useMakers();
  const { n, round, again } = useRounds(makers, (m) => newSession(m, { count: REVIEW_MAX, dueOnly: true }));
  if (error) return <LoadProblem title={title} exitHref={exitHref} retry={retry} />;
  if (!round) return <Loading title={title} exitHref={exitHref} />;
  if (!round.length) return <NothingDue key={n} exitHref={exitHref} />;
  return <SessionPlayer key={n} game="review" title={title} exercises={round} exitHref={exitHref} onAgain={again} />;
}

function NothingDue({ exitHref }: { exitHref: string }) {
  // Read once: this screen describes one moment.
  const [{ waiting, next, known, now }] = useState(() => { const s = snapshot(useStore.getState()), now = Date.now(), dues = Object.values(s.cards).map((c) => c.due); return { waiting: dueCount(s, now), next: Math.min(...dues.filter((d) => d > now)), known: dues.length, now }; });
  const text = waiting
    ? { head: "These need your ears or your voice", line: `${waiting > REVIEW_MAX ? "Many items are" : waiting === 1 ? "1 item is" : `${waiting} items are`} due, but your settings leave out sound or speaking. Turn them on when you are somewhere quiet.` }
    : known ? { head: "Nothing is fading right now", line: Number.isFinite(next) ? `Your next item comes back ${whenDue(next, now)}. I show it just before you forget it.` : "Learn something new and I will bring it back at the right time." }
      : { head: "Your review deck is empty", line: "Answer some questions first. I bring each one back just before you forget it." };
  return (
    <>
      <GameTop title={title} exitHref={exitHref} />
      <div className="stack-l" style={{ paddingTop: "8vh" }}>
        <CoachSays coach="platy" mood={waiting ? "thinking" : "happy"} size={112}><h2>{text.head}</h2><p style={{ marginTop: 6 }}>{text.line}</p></CoachSays>
        <div className="stack">{waiting > 0 && <LinkButton href="/settings" size="big" icon="gear" wide>Open settings</LinkButton>}<LinkButton href="/play/daily" size="big" colour={waiting ? "quiet" : undefined} wide>Learn something new</LinkButton><LinkButton href={exitHref} colour="quiet" wide>Go back</LinkButton></div>
      </div>
    </>
  );
}
