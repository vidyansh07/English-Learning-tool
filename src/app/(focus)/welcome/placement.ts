/** Twelve short questions, easy to hard, over the skills that need no microphone. */
import { SKILLS, type Skill } from "@/content/schema";
import type { SessionSummary } from "@/components/exercise/contract";
import type { Maker } from "@/engine/makers";
import { ratingOf, targetLevel } from "@/engine/rating";
import type { Exercise, ExerciseKind } from "@/engine/types";
import { currentLearner, newSession } from "@/lib/useMakers";

/** [skill, level 1–5]. Articles get three questions: they are the most common sticking point for Hindi speakers. */
const PLAN: [Skill, number][] = [["words", 1], ["articles", 1], ["structure", 2], ["grammar", 2], ["simplify", 2], ["articles", 3], ["money", 3], ["accent", 3], ["words", 3], ["grammar", 4], ["articles", 4], ["simplify", 5]];
/** Quick to answer on a phone: no typing, no long passages. */
const QUICK: ExerciseKind[] = ["choice", "gap", "fix"];

export function placementTest(makers: Maker[], sound: boolean): Exercise[] {
  const out: Exercise[] = [], cards = new Set<string>(), learner = currentLearner(), hear = sound && !learner.noAudio;
  for (const [skill, level] of PLAN) {
    const kinds: ExerciseKind[] = skill === "accent" ? [hear ? "listen" : "stress"] : QUICK;
    const levelShift = level - targetLevel(ratingOf(learner.ratings, skill));
    // Chance may bring the same card twice; a few tries are enough.
    for (let i = 0; i < 8; i++) { const ex = newSession(makers, { count: 1, review: 0, weak: 0, levelShift, filter: { skills: [skill], kinds } })[0]; if (!ex) break; if (cards.has(ex.card)) continue; cards.add(ex.card); out.push(ex); break; }
  }
  return out;
}

export interface SkillMark { skill: Skill; right: number; total: number; answers: boolean[] }
export interface Placed { marks: SkillMark[]; /** The skills to work on, weakest first. */ focus: Skill[]; strong?: SkillMark; weak?: SkillMark; /** Only skills with a miss count as weak. */ missed: Exercise[]; right: number; total: number; level: number }
export function readTest(list: Exercise[], s: SessionSummary): Placed {
  const by = new Map<Skill, SkillMark>(), answered = list.slice(0, s.total);
  for (const ex of answered) { const m = by.get(ex.skill) ?? { skill: ex.skill, right: 0, total: 0, answers: [] }, ok = !s.missed.some((x) => x.id === ex.id); m.total++; m.answers.push(ok); if (ok) m.right++; by.set(ex.skill, m); }
  const marks = [...by.values()], share = (m: SkillMark) => m.right / m.total;
  const sorted = [...marks].sort((a, b) => share(a) - share(b) || b.total - a.total), weak = sorted.find((m) => m.right < m.total);
  // One question can be luck, so a strong skill needs two answers or more, and most of them right.
  const strong = marks.filter((m) => m.total >= 2 && share(m) > 0.6 && m !== weak).sort((a, b) => share(b) - share(a) || b.total - a.total || SKILLS.indexOf(a.skill) - SKILLS.indexOf(b.skill))[0];
  // The highest level at which at least half of the answers were right.
  const level = [5, 4, 3, 2, 1].find((l) => { const at = answered.filter((x) => x.level >= l); return at.length >= 2 && at.filter((x) => !s.missed.some((y) => y.id === x.id)).length / at.length >= 0.5; }) ?? 1;
  return { marks, focus: sorted.filter((m) => m.right < m.total).slice(0, 2).map((m) => m.skill), strong, weak, missed: s.missed, right: s.right, total: s.total, level };
}
