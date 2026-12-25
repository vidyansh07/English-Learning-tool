"use client";
/** One lesson from the path: a short start, the right activity for its kind, then stars and the next step. */
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { fairSession } from "@/components/exercise/fair";
import { LessonSave, liftLesson } from "@/components/exercise/lesson";
import { holdBadges, releaseBadges } from "@/components/exercise/NewBadges";
import { Settle } from "@/components/exercise/parts";
import { Loading, LoadProblem, useRounds } from "@/components/exercise/round";
import { SessionPlayer } from "@/components/exercise/SessionPlayer";
import type { SessionSummary } from "@/components/exercise/contract";
import { CUSTOM_GAMES } from "@/components/games/registry";
import { CoachSays } from "@/components/art/CoachSays";
import { Button, LinkButton } from "@/components/ui";
import { lessonById, lessonStatus } from "@/engine/curriculum";
import { AUDIO_KINDS, matches, MIC_KINDS } from "@/engine/session";
import type { Maker } from "@/engine/makers";
import { useMakers } from "@/lib/useMakers";
import { useReady, useStore } from "@/store/store";
import { safePath } from "../../play/[game]/recipes";
import { backLabel, PATH, type LessonInfo } from "./exit";
import { LessonDone, type Outcome } from "./LessonDone";
import { LessonLocked, LessonStart } from "./LessonStart";
import { LessonTalk } from "./LessonTalk";

const CUSTOM: Partial<Record<LessonInfo["kind"], string>> = { story: "story-retell", lock: "brain-lock", boss: "boss" };

export function LessonScreen({ id }: { id: string }) {
  const lesson = lessonById(id)!, ready = useReady(), exitHref = safePath(useSearchParams().get("from")) ?? PATH;
  if (!ready) return <Loading title={lesson.title} exitHref={exitHref} />;
  return <Open key={id} lesson={lesson} exitHref={exitHref} />;
}

function Open({ lesson, exitHref }: { lesson: LessonInfo; exitHref: string }) {
  // Decided once: finishing the lesson must not pull this screen away from under the learner.
  const [locked] = useState(() => lessonStatus(useStore.getState().lessons, lesson.id) === "locked");
  const [play, setPlay] = useState(0), [done, setDone] = useState<Outcome | null>(null);
  const gain = useRef(0); // XP for finishing, once this play is saved
  useEffect(() => releaseBadges, []);
  const again = useCallback(() => { gain.current = 0; setDone(null); setPlay((n) => n + 1); }, []);
  /** Called as soon as there is a result, and again by "Continue". One play is saved once; a better second try only lifts it. */
  const save = useCallback((score: number) => {
    if (gain.current) { liftLesson(lesson.id, score); return; }
    const st = useStore.getState();
    gain.current = lesson.id in st.lessons ? 10 : 25; // as the store gives it
    st.finishLesson(lesson.id, score);
    holdBadges();
  }, [lesson.id]);
  if (locked) return <LessonLocked lesson={lesson} exitHref={exitHref} />;
  const finish = (o: Outcome) => { save(o.score); setDone((was) => was ?? o); }; // a game may report twice; the first one is shown
  if (done) return <LessonDone key={play} lesson={lesson} outcome={done} gain={gain.current} exitHref={exitHref} onAgain={again} />;
  if (lesson.kind === "talk") return <LessonSave value={save}><LessonTalk key={play} lesson={lesson} exitHref={exitHref} onFinish={finish} /></LessonSave>;
  const custom = CUSTOM[lesson.kind];
  if (custom) {
    const Game = CUSTOM_GAMES[custom]!;
    return <LessonSave value={save}><Game key={play} params={lesson.kind === "boss" ? { lesson: lesson.id } : { stage: lesson.stage }} exitHref={exitHref} onDone={(score) => finish({ score })} /></LessonSave>;
  }
  return <Questions key={play} lesson={lesson} first={play === 0} exitHref={exitHref} onFinish={finish} />;
}

/** Without sound or a microphone the lesson keeps its topic and changes the way of asking. */
function questions(makers: Maker[], lesson: LessonInfo, quiet: boolean) {
  const count = lesson.count ?? 8, filter = lesson.filter ?? {};
  const list = quiet ? [] : fairSession(makers, { count, filter, weak: 0.15 });
  if (list.length >= Math.min(4, count)) return list;
  const readable = makers.filter((m) => ![...MIC_KINDS, ...AUDIO_KINDS].includes(m.kind));
  const topic = { ...filter, kinds: undefined, skills: filter.kinds?.every((k) => k === "say" || k === "dictation") ? undefined : filter.skills };
  const pool = readable.some((m) => matches(m, topic)) && (topic.stages || topic.tags || topic.facets || topic.skills) ? topic : { skills: ["articles" as const, "grammar" as const, "words" as const] };
  return fairSession(readable, { count, filter: pool, weak: 0.15 });
}

function Questions({ lesson, first, exitHref, onFinish }: { lesson: LessonInfo; first: boolean; exitHref: string; onFinish: (o: Outcome) => void }) {
  const { makers, error, retry } = useMakers();
  const [on, setOn] = useState(!first), [quiet, setQuiet] = useState(false);
  const { n, round, again } = useRounds(makers, (m) => questions(m, lesson, quiet));
  if (error) return <LoadProblem title={lesson.title} exitHref={exitHref} retry={retry} />;
  if (!on) return <LessonStart lesson={lesson} exitHref={exitHref} ready={Boolean(round)} onStart={() => setOn(true)} />;
  if (!round) return <Loading title={lesson.title} exitHref={exitHref} />;
  const end = (r: SessionSummary): ReactNode => {
    // One right answer out of six is not a lesson, however clean it was.
    if (r.total * 2 < round.length) return (
      <Settle><div className="stack-l" style={{ paddingTop: "8vh" }}>
        <CoachSays coach={lesson.unit.coach} size={104}><h2>Let&apos;s do it without sound</h2><p style={{ marginTop: 6 }}>{r.total ? `You answered ${r.total} of ${round.length} questions. That is not enough to finish the lesson, but your answers are saved.` : "You skipped every question, so the lesson is not finished."} The same topic also works with reading and typing.</p></CoachSays>
        <div className="stack"><Button size="big" wide onClick={() => { setQuiet(true); again(); }}>Use reading questions</Button><LinkButton href={exitHref} colour="quiet" wide>{backLabel(exitHref)}</LinkButton></div>
      </div></Settle>
    );
    onFinish({ score: r.score, session: r }); // the lesson shows its own end screen
    return <span />;
  };
  return <SessionPlayer key={n} game="lesson" title={lesson.title} exercises={round} exitHref={exitHref} onFinish={end} />;
}
