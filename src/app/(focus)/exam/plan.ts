/** The Business Speaking Test: which tasks to ask, how to score them, and what to say about the result. */
import type { ExamTask } from "@/content/schema";
import type { Colour } from "@/components/ui";
import type { Spoken } from "@/components/talk/TalkBox";
import { analyseTalk, type TalkReport, type TalkScores } from "@/engine/speech";
import { shuffle, type Rng } from "@/engine/random";
import { fixHref } from "@/engine/stuck";
import type { TaskAnswer } from "@/lib/ai-types";
import type { ExamResult, State } from "@/store/state";

export type Version = "full" | "short";
export interface Part { n: number; title: string; line: string; tip: string; colour: Colour; practice: { label: string; href: string } }
export const PARTS: Part[] = [
  { n: 1, title: "Quick answers", line: "Short questions that clients ask all the time.", tip: "Answer in the first sentence. Then add one reason or one example.", colour: "wattle", practice: { label: "Play Tick & Talk", href: "/play/tick-talk" } },
  { n: 2, title: "Explain a project", line: "Tell somebody what you built and what changed.", tip: "Go in order: the problem, what you built, how it works, the result.", colour: "lagoon", practice: { label: "Practise explaining", href: "/play/client-chat?stage=explain" } },
  { n: 3, title: "Numbers and money", line: "Prices, revenue and results, said out loud.", tip: "Say the total first, then the working. Pause after each number.", colour: "gum", practice: { label: "Play Number Talk", href: "/play/number-talk" } },
  { n: 4, title: "A tough client", line: "Somebody is angry, worried or not convinced.", tip: "Show that you heard them. Then give one fact and one next step.", colour: "bottlebrush", practice: { label: "Practise with a tough client", href: "/play/client-chat?stage=objection" } },
  { n: 5, title: "Conclude and close", line: "Sum up the talk and agree on what happens next.", tip: "Two or three points, one clear question, then stop.", colour: "jacaranda", practice: { label: "Practise closing", href: "/play/client-chat?stage=closing" } },
];
const COUNTS: Record<Version, number[]> = { full: [3, 1, 2, 2, 1], short: [1, 1, 1, 1, 1] };
export const questionCount = (v: Version, part: number) => COUNTS[v][part - 1]!;
export const totalQuestions = (v: Version) => COUNTS[v].reduce((a, b) => a + b, 0);
/** Speaking and thinking time, plus reading each question and a short rest between parts. */
export function minutesFor(tasks: ExamTask[], v: Version): number {
  const seconds = PARTS.reduce((sum, p) => {
    const mine = tasks.filter((t) => t.part === p.n), one = mine.reduce((a, t) => a + t.prepSeconds + t.talkSeconds, 0) / Math.max(1, mine.length);
    return sum + COUNTS[v][p.n - 1]! * (one + 10) + 12;
  }, 20);
  return Math.round(seconds / 60);
}

/** Typing is slower than speaking, so written answers get three times as long. */
export const WRITE_FACTOR = 3;

/** Choose tasks for a test. Tasks from the last test come back only if nothing else is left. */
export function buildTest(tasks: ExamTask[], v: Version, used: Set<string>, rng: Rng = Math.random): ExamTask[] {
  return PARTS.flatMap((p) => {
    const mine = shuffle(tasks.filter((t) => t.part === p.n), rng);
    return [...mine.filter((t) => !used.has(t.id)), ...mine.filter((t) => used.has(t.id))].slice(0, COUNTS[v][p.n - 1]).sort((a, b) => a.level - b.level);
  });
}

/* Remember the last test: ids on this device, and question texts in the saved talks for other devices. */
const LAST = "kooka-exam-last";
export const talkTitle = (t: ExamTask) => t.prompt.slice(0, 90);
export function rememberTest(test: ExamTask[]): void { try { localStorage.setItem(LAST, JSON.stringify(test.map((t) => t.id))); } catch { /* storage is off: we may repeat a question */ } }
export function usedLastTime(tasks: ExamTask[], s: Pick<State, "talks" | "exams">): Set<string> {
  let ids: string[] = [];
  try { const raw: unknown = JSON.parse(localStorage.getItem(LAST) ?? "[]"); if (Array.isArray(raw)) ids = raw.map(String); } catch { /* nothing saved */ }
  const last = s.exams.findLast((e) => talksOf(s, e).length), titles = new Set(last ? talksOf(s, last).map((t) => t.title) : []);
  return new Set([...ids, ...tasks.filter((t) => titles.has(talkTitle(t))).map((t) => t.id)]);
}
/** The answers of one test are saved in the same moment as its result. */
export const talksOf = (s: Pick<State, "talks">, e: ExamResult) => s.talks.filter((t) => t.game === "exam" && t.at <= e.at && e.at - t.at < 5000);

/** One result for each test: a quick check that the AI then read again is not a second test, and its new score is not progress. */
export const oneEach = (exams: ExamResult[]) => exams.filter((e, i) => { const next = exams[i + 1]; return !(next?.ai && !e.ai && Boolean(next.short) === Boolean(e.short) && Boolean(next.written) === Boolean(e.written) && next.at - e.at < 60 * 60e3); });

/* ---------- Scoring ---------- */
export interface Answer { task: ExamTask; spoken: Spoken | null }
export interface Marked extends Answer { report: TalkReport; score: number; /** What the AI coach said, after the optional check. */ coached?: TaskAnswer<"coach"> }
export const NO_ANSWER: Spoken = { text: "", seconds: 1, typed: false };
export const emptyReport = (t: ExamTask) => analyseTalk({ ...NO_ANSWER, keyPoints: t.keyPoints });

export type SkillKey = keyof TalkScores;
export interface ExamScore { overall: number; parts: number[]; scores: TalkScores; /** All answers were typed, so there is no fluency score. */ written: boolean }
const mean = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0);

export function scoreTest(marked: Marked[]): ExamScore {
  const said = marked.filter((m) => !m.spoken?.typed), written = marked.some((m) => m.spoken) && marked.every((m) => !m.spoken || m.spoken.typed);
  const line = (k: SkillKey) => mean(marked.map((m) => m.report.scores[k]));
  const four = { clarity: line("clarity"), words: line("words"), grammar: line("grammar"), structure: line("structure") };
  // The saved result always needs five numbers. For a written test the fifth is neutral, and we never show it.
  const fluency = written ? mean(Object.values(four)) : mean(said.map((m) => m.report.scores.fluency));
  const parts = PARTS.map((p) => mean(marked.filter((m) => m.task.part === p.n).map((m) => m.score)));
  return { overall: mean(parts), parts, scores: { ...four, fluency }, written };
}

export const BANDS = [
  { name: "First draft", from: 0, line: "The ideas are there. Now they need more words and a clear order." },
  { name: "Getting there", from: 50, line: "A patient client can follow you. Fewer gaps will make it easy for everybody." },
  { name: "Solid", from: 70, line: "Clients understand you the first time. Now make it sharper." },
  { name: "Client-ready", from: 85, line: "Clear, calm and well ordered. You could give these answers on a real call today." },
] as const;
/** The top band needs the AI check: the app alone cannot find every grammar slip. */
export const bandOf = (n: number, ai: boolean) => BANDS.findLast((b) => (ai ? n : Math.min(n, 84)) >= b.from) ?? BANDS[0];

/* ---------- Advice ---------- */
export interface Advice { title: string; detail: string; action: { label: string; href: string } }
export function strongestPart(score: ExamScore): Part { return PARTS[score.parts.indexOf(Math.max(...score.parts))]!; }

/** One thing to fix: an unanswered part first, then the weakest of the skill lines and parts. */
export function oneFix(score: ExamScore, marked: Marked[]): Advice {
  const lowPart = PARTS[score.parts.indexOf(Math.min(...score.parts))]!, lowValue = score.parts[lowPart.n - 1]!;
  if (marked.some((m) => m.task.part === lowPart.n && !m.spoken)) return { title: `Say something in part ${lowPart.n}`, detail: `A question in "${lowPart.title}" had no answer. Two simple sentences always score more than silence. ${lowPart.tip}`, action: lowPart.practice };
  const skills = (Object.entries(score.scores) as [SkillKey, number][]).filter(([k]) => !(score.written && k === "fluency")).sort((a, b) => a[1] - b[1]);
  const [skill, value] = skills[0]!;
  if (lowValue < value - 5) return { title: `Practise part ${lowPart.n}: ${lowPart.title.toLowerCase()}`, detail: `It pulled your score down the most. ${lowPart.tip}`, action: lowPart.practice };
  return skillFix(skill, marked);
}
function skillFix(skill: SkillKey, marked: Marked[]): Advice {
  const reports = marked.map((m) => m.report);
  if (skill === "grammar") {
    const all = reports.flatMap((r) => r.corrections), tags = new Map<string, number>();
    for (const c of all) tags.set(c.tag, (tags.get(c.tag) ?? 0) + 1);
    const tag = [...tags].sort((a, b) => b[1] - a[1])[0]?.[0], one = all.find((c) => c.tag === tag);
    if (tag && one) return { title: `Say "${one.right}", not "${one.wrong}"`, detail: `${one.why} This was your most common grammar slip in the test.`, action: { label: "Fix this now", href: fixHref(tag) } };
    return { title: "Say longer, complete sentences", detail: "Your answers were too short to show your grammar. Add one reason to each answer.", action: { label: "Play Sentence Builder", href: "/play/sentence-builder" } };
  }
  if (skill === "fluency") {
    const fillers = reports.flatMap((r) => r.fillers).reduce((n, f) => n + f.count, 0), fast = mean(reports.filter((r) => r.wpm).map((r) => r.wpm));
    if (fast > 170) return { title: "Slow down", detail: `Your average was ${fast} words a minute. Clients follow 120 to 150 more easily.`, action: { label: "Copy a steady voice", href: "/play/echo" } };
    if (fillers > 2) return { title: "Swap fillers for silence", detail: `We heard about ${fillers} fillers, such as "uh" and "um". Close your mouth, breathe, then start the next sentence.`, action: { label: "Play Filler Free", href: "/play/filler-free" } };
    return { title: "Keep your sentences moving", detail: "There were long gaps between your words. Shorter sentences are easier to finish without a stop.", action: { label: "Play Tick & Talk", href: "/play/tick-talk" } };
  }
  if (skill === "words") {
    const count = new Map<string, { n: number; upgrades: string[] }>();
    for (const t of reports.flatMap((r) => r.tired)) count.set(t.word, { n: (count.get(t.word)?.n ?? 0) + t.count, upgrades: t.upgrades });
    const top = [...count].sort((a, b) => b[1].n - a[1].n)[0];
    if (top) return { title: `Replace the word "${top[0]}"`, detail: `You used it ${top[1].n} times. Try: ${top[1].upgrades.join(", ")}.`, action: { label: "Find better words", href: fixHref(`tired:${top[0]}`) } };
    return { title: "Use more different words", detail: "The same words came back in many answers. One exact word can replace three weak ones.", action: { label: "Play Word Upgrade", href: "/play/word-upgrade" } };
  }
  const missed = reports.flatMap((r) => r.covered.filter((c) => !c.hit)).length, asked = reports.flatMap((r) => r.covered).length;
  if (skill === "structure" || missed > asked / 3) return { title: "Cover every point you were asked for", detail: `You covered ${asked - missed} of ${asked} points. In your thinking time, count them on your fingers: one finger, one sentence.`, action: { label: "Play Pitch Puzzle", href: "/play/pitch-puzzle" } };
  return { title: "Sound sure of what you say", detail: "Words like \"maybe\", \"I think\" and \"a little bit\" hide a good idea. Say the point, then the reason.", action: { label: "Play Stronger Line", href: "/play/stronger-line" } };
}
