export type Rng = () => number;

/** Small seeded generator (mulberry32), so sessions, leagues and tests are repeatable. */
export function seeded(seed: string | number): Rng {
  let h = 1779033703;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 3432918353), (h = (h << 13) | (h >>> 19));
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(list: readonly T[], rng: Rng = Math.random): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}
export const pick = <T,>(list: readonly T[], rng: Rng = Math.random): T => list[Math.floor(rng() * list.length)]!;
export const sample = <T,>(list: readonly T[], n: number, rng: Rng = Math.random): T[] => shuffle(list, rng).slice(0, n);

/** Shuffle that never returns the original order (for "put in order" tasks). */
export function scramble<T>(list: readonly T[], rng: Rng = Math.random): T[] {
  if (new Set(list).size < 2) return [...list];
  for (let i = 0; i < 20; i++) {
    const s = shuffle(list, rng);
    if (s.some((x, k) => x !== list[k])) return s;
  }
  return [...list.slice(1), list[0]!];
}

let counter = 0;
/** Unique enough across devices: time, counter and randomness. */
export const uid = () => `${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 7)}`;
