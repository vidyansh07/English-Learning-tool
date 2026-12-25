"use client";
/** One sticking point: read the rule once, then eight questions on it. */
import { useMemo, useState } from "react";
import { Loading, LoadProblem, useRounds } from "@/components/exercise/round";
import { SessionPlayer } from "@/components/exercise/SessionPlayer";
import { GameTop } from "@/components/games/GameFrame";
import { CoachSays } from "@/components/art/CoachSays";
import { Button, Empty, LinkButton } from "@/components/ui";
import type { Maker } from "@/engine/makers";
import { mainWeak, weakTags } from "@/engine/stuck";
import { useMakers } from "@/lib/useMakers";
import { snapshot, useStore } from "@/store/store";
import { FixCard } from "./FixCard";
import { fixRound, SPECIAL, usable } from "./recipes";
import s from "./fix.module.css";

/** Points from speaking cannot be fixed by tapping: send the learner to the game that trains them. */
const SPEAK: Record<string, { head: string; line: string; href: string; label: string }> = {
  "talk:fillers": { head: "Fillers go away by speaking", line: "Close your mouth and breathe when you need a word. This game stops you at the first \"um\".", href: "/play/filler-free", label: "Play Filler Free" },
  "talk:pace": { head: "Train a steady speed", line: "Copy a calm voice, sentence by sentence.", href: "/play/echo", label: "Play Echo" },
  "talk:length": { head: "Say a little more", line: "One minute, one topic, six words to use.", href: "/play/tick-talk", label: "Play Tick & Talk" },
  "talk:structure": { head: "Train the order of your story", line: "Put the steps in the right place before you speak.", href: "/play/pitch-puzzle", label: "Play Pitch Puzzle" },
  "talk:polish": { head: "You are ready for a harder talk", line: "Spin the wheel and speak about what comes up.", href: "/play/pitch-spinner", label: "Play Pitch Spinner" },
};

/** Without a tag, or with one we do not know, take the weakest point of this learner. */
function chooseTag(makers: Maker[], asked?: string): string | null {
  if (asked && usable(makers, asked)) return asked;
  if (asked) return null;
  const s = snapshot(useStore.getState()), now = Date.now(), main = mainWeak(s, now);
  return [...(main ? [main.tag] : []), ...weakTags(s, now, 10)].find((t) => usable(makers, t)) ?? null;
}

export function FixRound({ tag: asked, exitHref }: { tag?: string; exitHref: string }) {
  const { makers, lib, error, retry } = useMakers();
  const [on, setOn] = useState(false);
  const tag = useMemo(() => (makers ? chooseTag(makers, asked) : null), [makers, asked]);
  const { n, round, again } = useRounds(makers, (m) => (tag ? fixRound(m, tag) : []));
  const { title } = SPECIAL.fix, speak = SPEAK[asked ?? ""];
  if (speak) return <><GameTop title={title} exitHref={exitHref} /><div className="stack-l" style={{ paddingTop: "8vh" }}><CoachSays coach="kooka" size={112}><h2>{speak.head}</h2><p style={{ marginTop: 6 }}>{speak.line}</p></CoachSays><LinkButton href={speak.href} size="big" wide>{speak.label}</LinkButton></div></>;
  if (error) return <LoadProblem title={title} exitHref={exitHref} retry={retry} />;
  if (!round || !lib) return <Loading title={title} exitHref={exitHref} />;
  if (!tag || !round.length) return <><GameTop title={title} exitHref={exitHref} /><Empty title={asked ? "Nothing to practise on this point yet" : "No weak point found yet"} action={<LinkButton href="/play/daily">Play the daily mix</LinkButton>}>{asked ? "There is nothing to ask about it with your settings. The daily mix still covers a bit of everything." : "Answer about 25 more questions. Then I can see where you get stuck."}</Empty></>;
  if (on) return <SessionPlayer key={n} game="fix" title={`Fix: ${round[0]!.tagLabel}`} exercises={round} exitHref={exitHref} onAgain={again} />;
  return (
    <>
      <GameTop title={title} exitHref={exitHref} />
      <FixCard tag={tag} lib={lib} makers={makers!} />
      <div className={s.dock}><Button size="big" wide onClick={() => setOn(true)}>Got it, ask me {round.length === 1 ? "1 question" : `${round.length} questions`}</Button></div>
    </>
  );
}
