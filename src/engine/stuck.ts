/**
 * The stuck radar. Reads recent work and answers three questions:
 * where are you stuck, why, and what is the one thing that breaks it?
 */
import { SKILLS } from "@/content/schema";
import type { Skill, Attempt } from "./types";
import { PASS } from "./types";
import type { State } from "@/store/state";
import { activeDays, dayTotal } from "@/store/state";
import { coachFor, type CoachId } from "./coaches";
import { dayOf, streak } from "./days";
import { nextRank, overall, RANKS, SKILL_INFO } from "./rating";
import { TIRED } from "./speech";

const DAY = 864e5;

export type InsightKind = "repeat-miss" | "leech" | "slow" | "plateau" | "avoid" | "tired-words" | "fillers" | "pace" | "cannot-produce" | "rushing" | "fading" | "structure" | "challenge" | "streak" | "win";
export interface Insight {
  /** Stable while the situation is the same, so a dismissed banner stays away. */
  id: string;
  kind: InsightKind;
  coach: CoachId;
  tone: "stuck" | "warn" | "good" | "challenge";
  /** What is happening. */
  title: string;
  /** Why it happens. */
  detail: string;
  /** How to break it. */
  fix: string;
  action: { label: string; href: string };
  /** 0–100, higher first. */
  weight: number;
  tag?: string;
}

export interface TagStat { tag: string; label: string; skill: Skill; seen: number; right: number; accuracy: number; medianMs: number; last: number }
export const median = (xs: number[]) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]!; };
const good = (a: Attempt) => a.score >= PASS;
const exercises = (s: State) => s.attempts.filter((a) => a.kind !== "talk" && a.kind !== "game");
export const fixHref = (tag: string) => `/play/fix?tag=${encodeURIComponent(tag)}`;

/** A word can also be practised by speaking; the point belongs to the skill where it is met most. */
const commonSkill = (l: Attempt[]): Skill => { const n = new Map<Skill, number>(); for (const a of l) n.set(a.skill, (n.get(a.skill) ?? 0) + 1); return [...n].sort((a, b) => b[1] - a[1])[0]![0]; };
/** Accuracy per sticking point over the last `window` attempts on it. */
export function tagStats(s: State, now: number, window = 10, days = 21): TagStat[] {
  const by = new Map<string, Attempt[]>();
  for (const a of exercises(s)) if (now - a.at < days * DAY) (by.get(a.tag) ?? by.set(a.tag, []).get(a.tag)!).push(a);
  return [...by].map(([tag, list]) => { const l = list.slice(-window); const right = l.filter(good).length; return { tag, label: s.tagNames[tag] ?? tag, skill: commonSkill(l), seen: l.length, right, accuracy: right / l.length, medianMs: median(l.filter(good).map((a) => a.ms)), last: l.at(-1)!.at }; });
}
/** Sticking points worth extra practice, worst first. */
export function weakTags(s: State, now: number, max = 5): string[] {
  return tagStats(s, now).filter((t) => t.seen >= 2 && t.accuracy < 0.7).sort((a, b) => a.accuracy - b.accuracy || b.seen - a.seen).slice(0, max).map((t) => t.tag);
}

export function insights(s: State, now: number): Insight[] {
  const out: Insight[] = [];
  const today = dayOf(now);
  const ex = exercises(s);
  const recent = ex.filter((a) => now - a.at < 14 * DAY);
  const stats = tagStats(s, now);
  const run = streak(activeDays(s), today);

  // 1. The same point keeps going wrong (and the last few tries have not already fixed it).
  const lately = (tag: string) => ex.filter((a) => a.tag === tag).slice(-5);
  const missed = stats.filter((t) => t.seen >= 4 && t.accuracy < 0.6 && !(lately(t.tag).length === 5 && lately(t.tag).filter(good).length >= 4)).sort((a, b) => (1 - b.accuracy) * b.seen - (1 - a.accuracy) * a.seen);
  // Several weak points in one skill are one problem: name it once, and give the first rule to fix.
  const bySkill = new Map<Skill, TagStat[]>();
  for (const t of missed) (bySkill.get(t.skill) ?? bySkill.set(t.skill, []).get(t.skill)!).push(t);
  const grouped = new Set<string>();
  for (const [k, list] of bySkill) {
    if (list.length < 2) continue;
    list.forEach((t) => grouped.add(t.tag));
    const seen = list.reduce((n, t) => n + t.seen, 0), wrong = list.reduce((n, t) => n + t.seen - t.right, 0);
    out.push({ id: `block:${k}`, kind: "repeat-miss", coach: coachFor(k).id, tone: "stuck", tag: list[0]!.tag, title: `Your main block is ${SKILL_INFO[k].block}`, detail: `${wrong} of your last ${seen} answers on ${list.length} points here were wrong. The hardest one now: ${list[0]!.label}.`, fix: "Fix one rule at a time. Start with this one, then the next one gets easier.", action: { label: "Start with this rule", href: fixHref(list[0]!.tag) }, weight: 78 + Math.min(11, wrong) });
  }
  for (const t of missed.filter((t) => !grouped.has(t.tag)).slice(0, 3)) {
    const wrong = t.seen - t.right;
    out.push({ id: `miss:${t.tag}`, kind: "repeat-miss", coach: coachFor(t.skill).id, tone: "stuck", tag: t.tag, title: `You are stuck on ${SKILL_INFO[t.skill].block}: ${t.label}`, detail: `${wrong} of your last ${t.seen} answers here were wrong. That is a missing rule, not bad luck.`, fix: "Read the rule once, then answer eight short questions on only this point.", action: { label: "Break it now", href: fixHref(t.tag) }, weight: 70 + Math.min(20, wrong * 3) });
  }
  // 2. One card that will not stay in memory.
  const leech = Object.entries(s.cards).filter(([, c]) => c.lapses >= 3 && c.s < 7).sort((a, b) => b[1].lapses - a[1].lapses)[0];
  if (leech) {
    const last = ex.filter((a) => a.card === leech[0]).at(-1);
    if (last) out.push({ id: `leech:${leech[0]}:${leech[1].lapses}`, kind: "leech", coach: coachFor(last.skill).id, tone: "stuck", tag: last.tag, title: `One item keeps slipping away: ${s.tagNames[last.tag] ?? last.tag}`, detail: `You have forgotten the same card ${leech[1].lapses} times. Repeating it more will not help.`, fix: "Give it a new hook: write your own sentence about a real client, then say it aloud three times.", action: { label: "Open my mistakes", href: "/progress/mistakes" }, weight: 62 });
  }
  // 3. Right but slow: still translating.
  const pace = median(recent.filter(good).map((a) => a.ms));
  const slow = stats.filter((t) => t.seen >= 5 && t.accuracy >= 0.8 && pace > 0 && t.medianMs > Math.max(9000, pace * 2)).sort((a, b) => b.medianMs - a.medianMs)[0];
  if (slow) out.push({ id: `slow:${slow.tag}`, kind: "slow", coach: "roo", tone: "warn", tag: slow.tag, title: `Right, but slow: ${slow.label}`, detail: `You take about ${Math.round(slow.medianMs / 1000)} seconds. You are probably translating from Hindi first.`, fix: "Play against the clock. When there is no time to translate, English comes first.", action: { label: "Speed it up", href: `/play/speed-round?tag=${encodeURIComponent(slow.tag)}` }, weight: 48 });
  // 4. You can recognise it but not produce it.
  for (const k of SKILLS) {
    const mine = recent.filter((a) => a.skill === k);
    const pickIt = mine.filter((a) => ["choice", "gap", "match", "multi", "listen"].includes(a.kind)), makeIt = mine.filter((a) => ["type", "order", "say", "dictation"].includes(a.kind));
    if (pickIt.length >= 10 && makeIt.length >= 5) {
      const p = pickIt.filter(good).length / pickIt.length, m = makeIt.filter(good).length / makeIt.length;
      if (p >= 0.8 && m < 0.55) out.push({ id: `produce:${k}`, kind: "cannot-produce", coach: coachFor(k).id, tone: "stuck", title: `${SKILL_INFO[k].name}: you see it, but cannot say it yet`, detail: `${pct(p)} right when you choose, ${pct(m)} when you make the sentence yourself.`, fix: "Stop choosing for a while. Type it and say it from memory, even if it feels slow.", action: { label: "Practise from memory", href: `/play/type-it?skill=${k}` }, weight: 66 });
    }
  }
  // 5. Fast and wrong: rushing.
  const last20 = ex.slice(-20);
  const rushed = last20.filter((a) => !good(a) && a.ms < 2200);
  if (last20.length === 20 && rushed.length >= 5 && now - last20.at(-1)!.at < DAY) out.push({ id: `rush:${today}`, kind: "rushing", coach: "kooka", tone: "warn", title: "You are answering faster than you are reading", detail: `${rushed.length} of your last 20 answers were wrong and took about two seconds.`, fix: "Read the sentence aloud in your head before you tap.", action: { label: "Try a calm round", href: "/play/quick-quiz" }, weight: 58 });
  // 6. A rating that has stopped moving.
  for (const k of SKILLS) {
    const mine = recent.filter((a) => a.skill === k);
    if (mine.length < 40 || mine.at(-1)!.at - mine[0]!.at < 6 * DAY) continue;
    const half = Math.floor(mine.length / 2), acc = (l: Attempt[]) => l.filter(good).length / l.length;
    const before = acc(mine.slice(0, half)), after = acc(mine.slice(half));
    const kinds = new Set(mine.map((a) => a.kind));
    // Questions get harder as you improve, so flat accuracy on harder questions is progress, not a stop.
    const level = (l: Attempt[]) => l.reduce((n, a) => n + a.level, 0) / l.length, harder = level(mine.slice(half)) - level(mine.slice(0, half)) > 0.1;
    if (!harder && Math.abs(after - before) < 0.04 && after < 0.88) out.push({ id: `flat:${k}:${Math.floor(now / (7 * DAY))}`, kind: "plateau", coach: coachFor(k).id, tone: "stuck", title: `${SKILL_INFO[k].name} has stopped growing`, detail: `Your accuracy has stayed near ${pct(after)} for a week${kinds.size <= 2 ? ", and you keep playing the same type of game" : ""}.`, fix: "Change the method, not the effort. Use it in real speech instead of answering questions.", action: { label: "Use it in a talk", href: "/play/tick-talk" }, weight: 56 });
  }
  // 7. Skills you avoid.
  if (activeDays(s).length >= 4 && recent.length >= 40) {
    const talks = s.talks.filter((t) => now - t.at < 6 * DAY).length;
    if (!talks && !s.settings.value.noMic) out.push({ id: `avoid:talk:${Math.floor(now / (3 * DAY))}`, kind: "avoid", coach: "kooka", tone: "warn", title: "You have not spoken for a while", detail: "Tapping answers is comfortable. Clients hear your voice, not your taps.", fix: "Sixty seconds is enough. Nobody listens except you.", action: { label: "Talk for one minute", href: "/play/tick-talk" }, weight: 64 });
    const cold = SKILLS.filter((k) => !recent.some((a) => a.skill === k)).filter((k) => k !== "fluency");
    if (cold[0]) out.push({ id: `avoid:${cold[0]}:${Math.floor(now / (3 * DAY))}`, kind: "avoid", coach: coachFor(cold[0]).id, tone: "warn", title: `${SKILL_INFO[cold[0]].name} is waiting for you`, detail: "Your rank uses the average of all eight skills, so a skipped one holds you back.", fix: "Five questions today are enough to start it moving.", action: { label: `Start ${SKILL_INFO[cold[0]].short}`, href: `/play/skill?skill=${cold[0]}` }, weight: 40 });
  }
  // 8. What your own speech shows.
  const talks = s.talks.filter((t) => t.wpm > 0).slice(-5), all = s.talks.slice(-5);
  if (all.length >= 2) {
    const count = new Map<string, number>();
    for (const t of all) for (const w of t.tired) count.set(w, (count.get(w) ?? 0) + 1);
    const top = [...count].sort((a, b) => b[1] - a[1])[0];
    if (top && top[1] >= 2) out.push({ id: `tired:${top[0]}`, kind: "tired-words", coach: "platy", tone: "stuck", tag: `tired:${top[0]}`, title: `You lean on the word "${top[0]}"`, detail: `It came up too often in ${top[1]} of your last ${all.length} talks.`, fix: `Next time try: ${TIRED[top[0]]?.join(", ") ?? "a more exact word"}.`, action: { label: "Find better words", href: fixHref(`tired:${top[0]}`) }, weight: 60 });
    const missedPoints = all.filter((t) => t.missed.length >= 2);
    if (missedPoints.length >= 2) out.push({ id: "structure", kind: "structure", coach: "kooka", tone: "stuck", title: "Your point gets lost halfway", detail: `In ${missedPoints.length} of your last ${all.length} talks, I did not hear two or more of the key points. Last time: ${missedPoints.at(-1)!.missed.slice(0, 2).join(" and ")}.`, fix: "Name three steps before you speak: problem, what we did, result. Then stop.", action: { label: "Train the order", href: "/play/pitch-puzzle" }, weight: 65 });
  }
  if (talks.length >= 2) {
    const f = avg(talks.map((t) => t.fillersPerMin)), w = avg(talks.map((t) => t.wpm));
    if (f >= 4) out.push({ id: "fillers", kind: "fillers", coach: "kooka", tone: "stuck", title: `About ${Math.round(f)} fillers a minute`, detail: "\"Uh\", \"eh\" and \"mm\" fill the time your brain needs to find the next word.", fix: "Replace each one with a closed mouth and one breath. Silence sounds confident.", action: { label: "Play Filler Free", href: "/play/filler-free" }, weight: 63 });
    if (w > 170 || w < 90) out.push({ id: "pace", kind: "pace", coach: "lyra", tone: "warn", title: w > 170 ? "You speak too fast to follow" : "Your sentences lose speed", detail: `Your average is ${Math.round(w)} words a minute. Clients are comfortable between 110 and 160.`, fix: w > 170 ? "Pause after every number and every name." : "Use shorter sentences. Finish one idea, then breathe.", action: { label: "Copy a steady voice", href: "/play/echo" }, weight: 50 });
  }
  // 9. Memories that are about to fade.
  const due = dueCount(s, now);
  if (due >= 12) out.push({ id: `due:${today}`, kind: "fading", coach: "platy", tone: "warn", title: due > REVIEW_MAX ? `Time to refresh ${REVIEW_MAX} items` : `${due} items are about to fade`, detail: "This is the best moment to see them again: just before you forget.", fix: "One short review now saves you learning them again later.", action: { label: "Review now", href: "/play/review" }, weight: 46 });
  // 10. Ready for the next rank.
  const r = overall(s.ratings), next = nextRank(s.rank);
  if (next && r >= next.min) out.push({ id: `rank:${next.index}`, kind: "challenge", coach: "roo", tone: "challenge", title: `Challenge open: become a ${next.name}`, detail: `Your rating reached ${r}. Win one boss round to hold the rank.`, fix: "Hard questions, three hearts, no hints. You can try again as often as you like.", action: { label: "Face the boss", href: `/play/boss?rank=${next.index}` }, weight: 90 });
  // 11. The streak ends tonight.
  if (run.current >= 2 && !run.doneToday && new Date(now).getHours() >= 17) out.push({ id: `streak:${today}`, kind: "streak", coach: "roo", tone: "warn", title: `Keep your ${run.current}-day streak`, detail: run.freezesLeft ? "You have a freeze, so a miss is fine. Three minutes still beats zero." : "Three minutes is enough to keep it.", fix: "Do one quick quiz.", action: { label: "Save my streak", href: "/play/quick-quiz" }, weight: 72 });
  // 12. Good news: something you broke through.
  for (const t of stats.filter((t) => t.seen >= 8)) {
    const list = ex.filter((a) => a.tag === t.tag), early = list.slice(0, 5), late = list.slice(-5);
    if (list.length >= 10 && early.filter(good).length <= 2 && late.filter(good).length >= 4) { out.push({ id: `win:${t.tag}`, kind: "win", coach: coachFor(t.skill).id, tone: "good", tag: t.tag, title: `You broke through: ${t.label}`, detail: `You started with ${early.filter(good).length} of 5. Your last five: ${late.filter(good).length} of 5.`, fix: "Use it on a real call this week. That locks it in.", action: { label: "See my progress", href: "/progress" }, weight: 45 }); break; }
  }
  return out.sort((a, b) => b.weight - a.weight);
}

/** One review round. Nobody has to clear more than this in a day. */
export const REVIEW_MAX = 20;
export const dueCount = (s: State, now: number) => Object.values(s.cards).filter((c) => c.due <= now).length;
export interface Weak { tag: string; label: string; skill: Skill }
/** The last twelve answers in one skill, from the last three weeks. */
const lastIn = (s: State, k: Skill, now: number) => exercises(s).filter((a) => a.skill === k && now - a.at < 21 * DAY).slice(-12);
/** Four of the last five answers were right: this point is on its way out, so another one matters more. */
const recovering = (s: State, tag: string) => { const l = s.attempts.filter((a) => a.tag === tag).slice(-5); return l.length >= 4 && l.filter((a) => !good(a)).length <= l.length - 4; };

/**
 * The one point to fix now. Today's plan, Kooka's message, the fix round and the progress page all use this,
 * so they name the same thing. In the first days a rule has only one or two answers: then the skill that goes
 * wrong most often decides, and the rule missed there last comes first.
 */
export function mainWeak(s: State, now: number): Weak | null {
  const stats = tagStats(s, now), of = (tag: string) => stats.find((t) => t.tag === tag), point = (tag: string, skill: Skill): Weak => ({ tag, label: s.tagNames[tag] ?? tag, skill });
  const lead = insights(s, now).find((i) => i.kind === "repeat-miss")?.tag, sure = lead && of(lead);
  if (sure && !recovering(s, sure.tag)) return point(sure.tag, sure.skill);
  const worst = SKILLS.map((k) => { const all = lastIn(s, k, now), wrong = all.filter((a) => !good(a)); return { k, wrong, share: all.length >= 3 ? wrong.length / all.length : 0 }; }).filter((x) => x.share >= 0.5).sort((a, b) => b.share - a.share || b.wrong.length - a.wrong.length);
  for (const { k, wrong } of worst) { const miss = wrong.findLast((a) => !recovering(s, a.tag)); if (miss) return point(miss.tag, k); }
  const small = weakTags(s, now, 20).find((tag) => of(tag)!.seen >= 3 && !recovering(s, tag));
  if (small) return point(small, of(small)!.skill);
  // One or two old misses are not a block when the rest of the skill goes well.
  const early = weakTags(s, now, 1)[0] ?? s.attempts.findLast((a) => a.game === "placement" && !good(a) && s.profile.value.focus?.[0] === a.skill)?.tag;
  if (!early || recovering(s, early)) return null;
  const skill = of(early)?.skill ?? s.attempts.findLast((a) => a.tag === early)!.skill, all = lastIn(s, skill, now);
  return all.length >= 5 && all.filter((a) => !good(a)).length / all.length <= 0.2 ? null : point(early, skill);
}
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
const pct = (n: number) => `${Math.round(n * 100)}%`;

/** Banners to show now: hides ones dismissed in the last three days. */
export function visibleInsights(s: State, now: number, max = 4): Insight[] {
  return insights(s, now).filter((i) => now - (s.dismissed[i.id] ?? 0) > 3 * DAY).slice(0, max);
}

/** A friendly tip for the very first days, when there is not enough data to diagnose anything. */
export function starterTip(s: State): Insight | null {
  if (s.attempts.length >= 25 || dayTotal(s, dayOf(Date.now())).items > 40) return null;
  return { id: "starter", kind: "win", coach: "kooka", tone: "good", title: "I am still getting to know you", detail: `After about ${Math.max(5, 25 - s.attempts.length)} more answers I can show exactly where you get stuck.`, fix: "Do today's plan. Answer honestly: misses teach me the most.", action: { label: "Start today's plan", href: "/play/daily" }, weight: 10 };
}
export const rankName = (i: number) => RANKS[i]!.name;
