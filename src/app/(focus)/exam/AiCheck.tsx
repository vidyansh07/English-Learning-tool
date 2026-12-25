"use client";
/** Optional: the AI coach reads the whole test, one answer after another. Only a finished check changes the score. */
import { useEffect, useRef, useState } from "react";
import { holdBadges } from "@/components/exercise/NewBadges";
import { Bar, Button, Icon, LinkButton, Notice } from "@/components/ui";
import { AiProblem, askAi, useAi } from "@/lib/ai";
import { useStore } from "@/store/store";
import { FOUR, mistakesOf, readable, recheck, type Coached, type Rechecked } from "./ai-check";
import type { ExamScore, Marked } from "./plan";
import s from "./exam.module.css";

const WAIT = 20, TRIES = 4;
const NAMES = { clarity: "Clarity", words: "Words", grammar: "Grammar", structure: "Structure" } as const;
const pause = (ms: number, signal: AbortSignal) => new Promise<void>((done) => { const t = setTimeout(done, ms); signal.addEventListener("abort", () => { clearTimeout(t); done(); }, { once: true }); });

export function AiCheck({ marked, before, short, after, onDone }: { marked: Marked[]; before: ExamScore; short: boolean; after: Rechecked | null; onDone: (r: Rechecked) => void }) {
  const ai = useAi(), { finishExam, regradeTalk, addMistakes } = useStore.getState(), todo = marked.filter(readable);
  const [at, setAt] = useState<number | null>(null), [note, setNote] = useState(""), [error, setError] = useState("");
  const got = useRef(new Map<string, Coached>()), stop = useRef<AbortController | null>(null), saved = useRef(false);
  useEffect(() => () => stop.current?.abort(), []);

  const run = async () => {
    const mine = (stop.current = new AbortController()), { signal } = mine;
    setError(""); setNote("");
    for (const [i, m] of todo.entries()) {
      if (got.current.has(m.task.id)) continue; // read before the last stop
      setAt(i);
      for (let n = 1; ; n++) {
        try {
          got.current.set(m.task.id, await askAi("coach", { text: m.spoken!.text.slice(0, 4000), task: m.task.prompt.slice(0, 500), typed: m.spoken!.typed, keyPoints: m.task.keyPoints.slice(0, 8).map((k) => k.label.slice(0, 100)) }, signal));
          break;
        } catch (e) {
          if (signal.aborted) return;
          // Free AI plans allow a few answers a minute, so a busy service is normal here.
          if (e instanceof AiProblem && e.code === "busy" && n < TRIES) { setNote(`The AI is busy. I will try again in ${WAIT} seconds.`); await pause(WAIT * 1000, signal); if (signal.aborted) return; setNote(""); continue; }
          setError(e instanceof AiProblem ? e.message : "The AI did not answer. Try again."); setAt(null); return;
        }
      }
      if (signal.aborted) return;
    }
    setAt(null);
    if (saved.current) return;
    saved.current = true;
    const r = recheck(marked, got.current);
    for (const m of r.marked) if (m.coached) { const { clarity, words, grammar, structure } = m.report.scores; regradeTalk(m.spoken!.text, { clarity, words, grammar, structure }); addMistakes(mistakesOf(m.coached)); }
    finishExam({ overall: r.score.overall, parts: r.score.parts, scores: r.score.scores, ai: true, written: r.score.written, short });
    holdBadges();
    onDone(r);
  };
  const halt = () => { stop.current?.abort(); setAt(null); setNote(""); };

  if (after) return <Changed before={before} after={after} />;
  if (!todo.length || (ai.checking && at === null)) return null;
  if (!ai.ready) return <p className={`muted small ${s.aiLine}`}>This quick check stops at 84, because it cannot find every grammar slip. A score of 85 or more needs the AI coach. <LinkButton href="/settings#ai" colour="plain" size="small">Connect the free AI coach</LinkButton></p>;
  const count = `${todo.length} ${todo.length === 1 ? "answer" : "answers"}`, done = got.current.size;
  return (
    <section className={s.aiCheck} aria-label="Check with AI">
      <h2>Get a stricter check</h2>
      {at === null ? <>
        <p>This quick check stops at 84, because it cannot find every grammar slip. The AI coach reads every sentence. Your new score can go up or down.</p>
        {error && <Notice colour="bottlebrush">{error}{done > 0 && ` I have already read ${done} of ${count}.`}</Notice>}
        <div><Button colour="jacaranda" icon="sparkle" onClick={() => void run()}>{done ? "Go on with the check" : "Check my answers with AI"}</Button></div>
        <p className="muted small">This sends the words of your {count} to the AI service, not your voice.</p>
      </> : <>
        <Bar value={done} max={todo.length} colour="jacaranda" label="Answers read" />
        <p role="status">{note || `Reading answer ${at + 1} of ${todo.length}. Please stay on this page.`}</p>
        <div><Button colour="quiet" onClick={halt}>Stop the check</Button></div>
      </>}
    </section>
  );
}

/** Both numbers stay visible, so nobody wonders where the first score went. */
function Changed({ before, after }: { before: ExamScore; after: Rechecked }) {
  const was = before.overall, now = after.score.overall, moved = (a: number, b: number) => (a === b ? `stays at ${b}` : `${b > a ? "up" : "down"} from ${a} to ${b}`);
  return (
    <section className={s.aiCheck} aria-label="What the AI check changed">
      <h2>What the AI check changed</h2>
      <p><strong>Your score {was === now ? `stays at ${now}.` : `went ${moved(was, now)}.`}</strong> {after.slips > 0 ? `The coach found ${after.slips} ${after.slips === 1 ? "slip" : "slips"} in your sentences. The most useful ones are in your mistakes notebook.` : "The coach found no grammar slips in your sentences."}</p>
      <ul className={s.changes}>{FOUR.map((k) => { const a = before.scores[k], b = after.score.scores[k]; return <li key={k}><strong>{NAMES[k]}</strong><span className="num">{moved(a, b)}</span>{a !== b && <Icon name="down" size={20} className={b > a ? s.rose : s.fell} />}</li>; })}</ul>
      <p className="muted small">{before.written ? "" : "Fluency did not change: the app measures it from your pace. "}Both scores are in your results below. AI can be wrong, so read its notes on each answer.</p>
    </section>
  );
}
