"use client";
/** Story Retell: hear a short story, check the words, answer three questions, then tell it in your own words. */
import { useLessonResult } from "@/components/exercise/lesson";
import { useEffect, useMemo, useRef, useState } from "react";
import { Celebrate } from "@/components/art/Celebrate";
import { holdBadges } from "@/components/exercise/NewBadges";
import { useScoreTalk } from "@/components/talk/Scorecard";
import type { Spoken } from "@/components/talk/TalkBox";
import { Button, Card, Chip, Empty, LinkButton, Notice, Skeleton } from "@/components/ui";
import type { Story } from "@/content/schema";
import { loadPack } from "@/content/load";
import { dayOf } from "@/engine/days";
import { gameById } from "@/engine/games";
import type { TalkReport } from "@/engine/speech";
import { snapshot, useReady, useSettings, useStore } from "@/store/store";
import type { GameProps } from "./contract";
import { GameIntro, GameResult, GameTop } from "./GameFrame";
import { TalkResult } from "./speaking/TalkResult";
import lock from "./memory/memory.module.css";
import { Pins } from "./memory/Pins";
import { DOMAIN_INFO, levelName, retellCap, retellTitle, storyOfDay, storyTag, TOLD } from "./memory/stories";
import m from "./memory/story.module.css";
import { StoryReader, useStoryVoice } from "./memory/StoryReader";
import { Questions, Retell, Words } from "./memory/StorySteps";

const GAME = gameById("story-retell")!, STEPS = ["Listen", "Words", "Questions", "Retell"] as const;

export default function StoryRetell({ params: { id, stage }, exitHref, onDone }: GameProps) {
  const ready = useReady();
  const [list, setList] = useState<Story[] | null>(null), [failed, setFailed] = useState(false), [n, setN] = useState(0), [other, setOther] = useState<string>();
  useEffect(() => { let on = true; setFailed(false); loadPack("stories").then((l) => { if (on) setList(l); }, () => { if (on) setFailed(true); }); return () => { on = false; }; }, [n]);
  const story = useMemo(() => {
    if (!list || !ready) return null;
    return list.find((s) => s.id === (other ?? id)) ?? storyOfDay(list, snapshot(useStore.getState()), dayOf(Date.now()), stage) ?? null;
  }, [list, ready, id, stage, other]);
  if (failed) return <><GameTop title={GAME.title} exitHref={exitHref} /><Empty title="The stories did not load" action={<Button icon="refresh" onClick={() => setN(n + 1)}>Try again</Button>}>Check your internet, then try again.</Empty></>;
  if (!story || !list) return <><GameTop title={GAME.title} exitHref={exitHref} /><div className="stack"><Skeleton h={120} /><Skeleton h={280} /></div></>;
  const nextStory = () => { const i = list.indexOf(story); setOther(list[(i + 1) % list.length]!.id); };
  return <Play key={story.id} story={story} exitHref={exitHref} onDone={onDone} onOther={onDone ? undefined : nextStory} />;
}

type Phase = "intro" | 0 | 1 | 2 | 3 | "end";
function Play({ story, exitHref, onDone, onOther }: { story: Story; exitHref: string; onDone?: (score: number) => void; onOther?: () => void }) {
  const { noAudio } = useSettings(), voice = useStoryVoice(story), score = useScoreTalk(), finishGame = useStore((s) => s.finishGame);
  const [phase, setPhase] = useState<Phase>("intro"), [quiz, setQuiz] = useState({ right: 0, total: 3 }), [talk, setTalk] = useState<{ spoken: Spoken; report: TalkReport } | null>(null);
  const began = useRef(0), told = useRef(false);
  const go = (p: Phase) => { voice.say.stop(); setPhase(p); window.scrollTo({ top: 0 }); };
  const quizScore = quiz.right / quiz.total, final = talk ? 0.3 * quizScore + (0.7 * talk.report.overall) / 100 : quizScore * 0.6;
  useLessonResult(phase === "end" ? final : null);
  const task = `Retell the story "${story.title}" in your own words, as if to a client.`;

  const retold = (spoken: Spoken) => { setTalk({ spoken, report: score(spoken, { game: GAME.id, title: story.title, keyPoints: story.keyPoints, level: story.level, exact: true, limit: retellCap(story) }) }); holdBadges(); go("end"); };
  const skipped = () => { finishGame({ game: GAME.id, skill: "structure", level: story.level, score: quizScore, ms: Date.now() - began.current, xp: 8 + quiz.right * 6, tag: storyTag(story.id), tagLabel: story.title }); holdBadges(); go("end"); };
  const finish = onDone ? () => { if (!told.current) { told.current = true; onDone(final); } } : undefined;

  return (
    <>
      <GameTop title={phase === "intro" ? GAME.title : story.title} exitHref={exitHref} />
      {phase === "intro" && <GameIntro game={GAME} startLabel={noAudio ? "Read the story" : "Hear the story"} onStart={() => { began.current = Date.now(); go(0); if (!noAudio) void voice.play(0); }}>
        <div className={m.cover} data-domain={story.domain}><h3>{story.title}</h3><p>{story.paragraphs[0]!.split(/(?<=[.!?]['"]?)\s/)[0]}</p><p className={m.coverMeta}><span>{DOMAIN_INFO[story.domain].name}</span><span>{levelName(story.level)}</span><span>{story.paragraphs.length} short parts</span></p></div>
      </GameIntro>}
      {typeof phase === "number" && <Pins labels={STEPS} at={phase} />}
      {phase === 0 && <>
        <header className={lock.head}><h2>{noAudio ? "Read the story aloud" : "Listen first"}</h2><p className="muted">{noAudio ? "Tap an underlined word to see its meaning." : "Follow the text, or hide it and train your ear."}</p></header>
        <StoryReader story={story} voice={voice} extra={<Button size="big" wide colour={voice.heard || noAudio || voice.say.failed ? undefined : "quiet"} onClick={() => go(1)}>Go to the words</Button>} />
      </>}
      {phase === 1 && <Words story={story} onNext={() => go(2)} />}
      {phase === 2 && <Questions story={story} onNext={(right, total) => { setQuiz({ right, total }); go(3); }} />}
      {phase === 3 && <Retell story={story} onDone={retold} onSkip={skipped} />}
      {phase === "end" && <End story={story} talk={talk} quiz={quiz} task={task} exitHref={exitHref} onOther={onOther} onContinue={finish} onAgain={() => { setTalk(null); go(talk ? 3 : 0); }} />}
    </>
  );
}

function End({ story, talk, quiz, task, exitHref, onOther, onAgain, onContinue }: { story: Story; talk: { spoken: Spoken; report: TalkReport } | null; quiz: { right: number; total: number }; task: string; exitHref: string; onOther?: () => void; onAgain: () => void; onContinue?: () => void }) {
  const [checked, setChecked] = useState<{ n: number; hits: number } | null>(null), total = story.keyPoints.length, share = { exitHref, onAgain, onContinue };
  const others = onOther && <div className="row-wrap" style={{ justifyContent: "center" }}><Button colour="plain" icon="shuffle" onClick={onOther}>Another story</Button><LinkButton colour="plain" href="/stories" icon="book">All stories</LinkButton></div>;
  const lesson = <Card className="stack-s"><h3>Take this with you</h3><p>{story.takeaway}</p></Card>;
  if (!talk) return (
    <GameResult game={GAME} title="Story finished" mood="calm" sound={null} {...share} line="You skipped the retelling today. That is the part that builds your speaking, so try it next time." stats={[{ label: "questions right", value: `${quiz.right}/${quiz.total}`, colour: "wattle" }]} below={others}>
      <div className="stack">{lesson}<Notice icon="mic">Two sentences are enough to start: what went wrong, and how it ended.</Notice></div>
    </GameResult>
  );
  const { n, hits } = checked ?? { n: talk.report.overall, hits: talk.report.covered.filter((c) => c.hit).length }, won = hits >= TOLD && n >= 70;
  return (
    <>
      {won && <Celebrate />}
      <TalkResult coach={GAME.coach} mood={won ? "wow" : hits >= TOLD ? "happy" : "thinking"} sound={hits >= TOLD ? "win" : null} title={retellTitle(hits, total)} {...share}
        line={hits === total ? "Every point was there." : hits ? `I heard ${hits} of its ${total} points.` : `I heard none of its ${total} points. Look at the story once more, then say who had the problem and how it ended.`}
        report={talk.report} spoken={talk.spoken} task={task} keyPoints={story.keyPoints} source={story.paragraphs.join(" ")} limit={retellCap(story)} onChecked={(n, hits) => setChecked({ n, hits })}
        facts={<><Chip colour="reef">{hits}/{total} points</Chip><Chip colour="wattle">{quiz.right}/{quiz.total} questions right</Chip></>}
        below={<>{lesson}{others}</>} />
    </>
  );
}
