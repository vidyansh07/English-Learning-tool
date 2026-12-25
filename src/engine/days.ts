/** Calendar helpers. A "day" is the learner's local date as YYYY-MM-DD. */
export type Day = string;
export function dayOf(t: number | Date): Day {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function addDays(day: Day, n: number): Day {
  const [y, m, d] = day.split("-").map(Number);
  return dayOf(new Date(y!, m! - 1, d! + n, 12));
}
export function daysBetween(a: Day, b: Day): number {
  const t = (x: Day) => { const [y, m, d] = x.split("-").map(Number); return Date.UTC(y!, m! - 1, d!); };
  return Math.round((t(b) - t(a)) / 864e5);
}
/** Monday of the week that contains `day`. */
export function weekOf(day: Day): Day {
  const [y, m, d] = day.split("-").map(Number);
  const dow = (new Date(y!, m! - 1, d!, 12).getDay() + 6) % 7;
  return addDays(day, -dow);
}

export interface Streak { current: number; best: number; frozen: Day[]; doneToday: boolean; freezesLeft: number }

/**
 * Consecutive active days. One freeze is earned for every 7 active days (max 2 in hand)
 * and is used automatically for a missed day, so one busy day never ruins a good habit.
 */
export function streak(active: Iterable<Day>, today: Day): Streak {
  const days = [...new Set(active)].filter((d) => d <= today).sort();
  const none = { current: 0, best: 0, frozen: [], doneToday: false, freezesLeft: 0 };
  if (!days.length) return none;
  let current = 0, best = 0, freezes = 0, frozen: Day[] = [], sinceFreeze = 0;
  let prev: Day | null = null;
  const step = (gap: number, from: Day): boolean => {
    if (gap > freezes) return false;
    for (let i = 1; i <= gap; i++) frozen.push(addDays(from, i));
    freezes -= gap;
    return true;
  };
  for (const d of days) {
    if (prev) {
      const missed = daysBetween(prev, d) - 1;
      if (missed > 0 && !step(missed, prev)) { current = 0; sinceFreeze = 0; frozen = []; }
    }
    current++;
    if (++sinceFreeze === 7) { sinceFreeze = 0; freezes = Math.min(2, freezes + 1); }
    best = Math.max(best, current);
    prev = d;
  }
  const missedNow = daysBetween(prev!, today) - 1;
  if (missedNow > 0 && !step(missedNow, prev!)) return { ...none, best };
  return { current, best, frozen, doneToday: prev === today, freezesLeft: freezes };
}
