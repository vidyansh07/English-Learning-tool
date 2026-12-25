/** Today's plan and Kooka's one message. Worked out in one place, so every screen names the same weak point. */
import { SKILLS } from "@/content/schema";
import { coachFor } from "@/engine/coaches";
import { lessonById, nextLesson } from "@/engine/curriculum";
import { dayOf } from "@/engine/days";
import { SKILL_INFO } from "@/engine/rating";
import { dailyPlan, type PlanStep } from "@/engine/rewards";
import { dueCount, fixHref, mainWeak, REVIEW_MAX, starterTip, tagStats, visibleInsights, weakTags, type Insight, type Weak } from "@/engine/stuck";
import { PASS, type Attempt, type Skill } from "@/engine/types";
import { dayTotal, type State } from "@/store/state";

const upper = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** A hidden tip comes back after three days, as in visibleInsights. */
const DAY = 864e5, HIDE = 3 * DAY, wrongOnes = (l: Attempt[]) => l.filter((a) => a.score < PASS);
/** The last twelve answers in one skill, from the last three weeks. */
const lastIn = (s: State, k: Skill, now: number) => s.attempts.filter((a) => a.skill === k && a.kind !== "talk" && a.kind !== "game" && now - a.at < 21 * DAY).slice(-12);

/** Some points have only four questions, so four answers are a round. */
const FIX_ROUND = 4;
const todayFix = (s: State, now: number) => s.attempts.filter((a) => a.game === "fix" && dayOf(a.at) === dayOf(now));

/** The point trained today, or else the main weak point: a step keeps the name of what was done, not of what comes next. */
function planPoint(s: State, now: number): Weak | null {
  const count = new Map<string, number>();
  for (const a of todayFix(s, now)) count.set(a.tag, (count.get(a.tag) ?? 0) + 1);
  const tag = [...count].sort((a, b) => b[1] - a[1])[0]?.[0];
  return tag ? { tag, label: s.tagNames[tag] ?? tag, skill: tagStats(s, now).find((t) => t.tag === tag)!.skill } : mainWeak(s, now);
}

/** The weak point comes first: it is the most useful thing in the plan, even on a day with only three minutes. */
export function todaysPlan(s: State, now: number): PlanStep[] {
  const weak = planPoint(s, now), fixed = todayFix(s, now).length, learned = Object.entries(s.lessons).filter(([, l]) => dayOf(l.at) === dayOf(now)).sort((a, b) => b[1].at - a[1].at)[0]?.[0];
  const steps = dailyPlan(s, now, weak, (learned ? lessonById(learned) : undefined) ?? nextLesson(s.lessons)).map((x): PlanStep =>
    x.id === "weak" && weak ? { ...x, title: `Fix: ${SKILL_INFO[weak.skill].block}`, why: upper(weak.label), done: fixed >= FIX_ROUND, started: fixed > 0 && fixed < FIX_ROUND }
    : x.id === "daily" && dueCount(s, now) ? { ...x, why: "Old items before they fade, plus new ones at your level" } : x);
  return [...steps.filter((x) => x.id === "weak"), ...steps.filter((x) => x.id !== "weak")];
}
export const nextStep = (steps: PlanStep[]) => steps.find((x) => !x.done);

/** Items still worth reviewing today. Twenty a day are enough, however many wait. */
export const reviewsLeft = (s: State, now: number) => Math.min(dueCount(s, now), Math.max(0, REVIEW_MAX - dayTotal(s, dayOf(now)).reviews));

export interface Message { /** The insight behind it; null when the learner cannot hide it. */ id: string | null; mood: "thinking" | "happy" | "calm"; title: string; /** The one small point to learn, shown on its own line. */ rule?: string; why: string; how?: string; action?: { label: string; href: string } }

/** Kooka's message: where you are stuck, why, and the one thing to do now. The rest goes to "Your coaches noticed". */
export function todaysMessage(s: State, now: number, steps: PlanStep[]): { main: Message; others: Insight[] } {
  const weak = mainWeak(s, now), next = nextStep(steps), step = steps.find((x) => x.id === "weak");
  const go = next && { label: `${next.started ? "Continue" : steps.some((x) => x.done) ? "Next" : "Start"}: ${next.title.replace(/^Fix: /, "")}, ${next.minutes}\u00a0min`, href: next.href };
  const tips = visibleInsights(s, now, 20).filter((t) => !(t.kind === "fading" && !reviewsLeft(s, now)));
  const own = weak && tips.find((t) => t.kind === "repeat-miss" && t.tag === weak.tag);
  // One answer to "where am I stuck": other points of the same kind wait on the progress page.
  const others = weak ? tips.filter((t) => t.kind !== "repeat-miss" && t.tag !== weak.tag) : tips;
  const show = (i: Insight, action = i.action): Message => ({ id: i.id, mood: i.tone === "stuck" ? "thinking" : i.tone === "warn" ? "calm" : "happy", title: i.title, why: i.detail, how: i.fix, action });

  const done = todayFix(s, now);
  if (weak && done.length >= FIX_ROUND && done.some((a) => a.skill === weak.skill)) {
    const right = done.filter((a) => a.score >= PASS).length;
    return { main: { id: null, mood: "happy", title: `You worked on ${SKILL_INFO[weak.skill].block} today`, why: `${right} of ${done.length} right. This stays your main point until most of your answers on it are right.`, how: "Go on with the plan. The next round on this point is tomorrow.", action: go }, others };
  }
  const lead = own ?? (weak && early(s, now, weak)), hidden = weak && [`weak:${weak.tag}`, `miss:${weak.tag}`, `block:${weak.skill}`].some((id) => now - (s.dismissed[id] ?? 0) <= HIDE);
  if (weak && lead && !hidden) {
    // The small point gets its own line, so the title and the reason stay short.
    const said = (t: string) => t.replace(`: ${weak.label}`, "").replace(" The hardest one now.", "");
    return { main: { ...show(lead, { ...lead.action, label: step ? `${step.started ? "Continue" : lead.action.label}, ${step.minutes}\u00a0min` : lead.action.label }), title: said(lead.title), rule: upper(weak.label), why: said(lead.detail) }, others };
  }
  if (others[0]) return { main: show(others[0]), others: others.slice(1) };
  if (weak) return { main: { id: null, mood: "happy", title: "Your plan is ready", why: `${steps.length} short steps today. Each one starts and ends on its own, so you can stop in between.`, action: go }, others };
  const hello = starterTip(s);
  if (hello) return { main: { ...show(hello, go || hello.action), id: null }, others };
  return { main: { id: null, mood: "happy", title: "Nothing is blocking you today", why: "Every point you practised lately is going well. Follow the plan and let me push you a little further.", action: go }, others };
}

/** The first days: too few answers for a pattern, but enough to know where to begin. */
function early(s: State, now: number, weak: Weak): Insight {
  const block = SKILL_INFO[weak.skill].block, all = lastIn(s, weak.skill, now), missed = wrongOnes(all).length, first = all.every((a) => a.game === "placement"), stat = tagStats(s, now).find((t) => t.tag === weak.tag);
  const why = first ? (all.length === 1 ? "You missed the question on this in your first test." : `You missed ${missed} of ${all.length} questions on this in your first test.`)
    : missed * 2 >= all.length || !stat ? `${missed} of your last ${all.length} answers on this were wrong.` : `You missed it ${stat.seen - stat.right} of the last ${stat.seen} times.`;
  return {
    id: `weak:${weak.tag}`, kind: "repeat-miss", coach: coachFor(weak.skill).id, tone: "stuck", tag: weak.tag, weight: 70,
    title: first ? `Start with ${block}` : `Your weak point right now: ${block}`,
    detail: why,
    fix: "Read the short explanation once, then answer a few questions on only this point.", action: { label: "Break it now", href: fixHref(weak.tag) },
  };
}
