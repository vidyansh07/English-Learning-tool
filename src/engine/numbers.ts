/** Money and number talk: Indian counting (lakh, crore) to the way Australians say it. */
import { numberToWords, decimalWords } from "./text";
import { pick, sample, shuffle, type Rng } from "./random";
import type { Exercise } from "./types";

/** 1_250_000 → "1.25 million". */
export function shortNumber(n: number): string {
  for (const [size, name] of [[1e9, "billion"], [1e6, "million"]] as const) if (n >= size) return `${trim(n / size)} ${name}`;
  return n.toLocaleString("en-AU");
}
const trim = (n: number) => String(Math.round(n * 100) / 100);
export function sayNumber(n: number): string {
  for (const [size, name] of [[1e9, "billion"], [1e6, "million"]] as const) {
    if (n >= size && Math.round((n / size) * 100) / 100 === n / size) return `${decimalWords(n / size)} ${name}`;
  }
  return numberToWords(n);
}
/** 250_000 → "2.5 lakh". */
export function indianNumber(n: number): string {
  if (n >= 1e7) return `${trim(n / 1e7)} crore`;
  if (n >= 1e5) return `${trim(n / 1e5)} lakh`;
  return n.toLocaleString("en-IN");
}

const base = { skill: "money" as const, more: { href: "/play/number-talk", label: "Number Talk" } };
const AMOUNTS = [150000, 250000, 400000, 750000, 900000, 1000000, 1200000, 1500000, 2500000, 4000000, 7500000, 10000000, 12500000, 20000000, 35000000, 50000000, 120000000, 250000000, 1000000000];

export const NUMBER_TYPES = ["lakh", "percent", "profit", "margin", "say", "hear", "teen"] as const;
export type NumberType = (typeof NUMBER_TYPES)[number];
export const kindOfNumber = (t: NumberType) => (t === "say" ? "say" : t === "hear" || t === "teen" ? "listen" : "choice") as "say" | "listen" | "choice";
export function numberExercise(rng: Rng, level = 3, type: NumberType = pick(NUMBER_TYPES, rng)): Exercise {
  const id = `n${Math.floor(rng() * 1e9).toString(36)}`;
  if (type === "lakh") {
    const n = pick(AMOUNTS.filter((a) => (level < 3 ? a <= 1e7 : true)), rng);
    const wrong = shuffle([n * 10, n / 10, n * 100, n / 100].filter((x) => x >= 1000), rng).map(shortNumber);
    return { ...base, kind: "choice", id, card: `num:lakh:${n}`, tag: "num:lakh", tagLabel: "lakh and crore", level: n >= 1e7 ? 4 : 3, prompt: "Say it the Australian way", question: `${indianNumber(n)} dollars is the same as…`, options: shuffle([`$${shortNumber(n)}`, ...wrong.slice(0, 3).map((w) => `$${w}`)], rng), answer: `$${shortNumber(n)}`, why: "1 lakh = 100 thousand. 10 lakh = 1 million. 1 crore = 10 million. Australian clients do not know lakh or crore." };
  }
  if (type === "teen") {
    const t = pick([13, 14, 15, 16, 17, 18, 19], rng), other = (t - 10) * 10;
    const right = rng() < 0.5 ? t : other;
    return { ...base, skill: "accent", kind: "listen", id, card: `num:teen:${t}`, tag: "num:teen", tagLabel: "-teen and -ty numbers", level: 3, prompt: "Which number do you hear?", say: `It costs ${numberToWords(right)} dollars.`, options: [`$${t}`, `$${other}`], answer: `$${right}`, why: "Thir-TEEN has the strong beat at the end. THIR-ty has it at the start. If a price matters, say the digits too: \"fifteen, one-five\"." };
  }
  if (type === "say" || type === "hear") {
    const n = pick([1450, 2400, 3750, 8900, 12500, 18600, 47000, 96000, 115000, 240000, 385000, 1200000, 2750000, 4300000], rng);
    if (type === "say") return { ...base, kind: "say", id, card: `num:say:${n}`, tag: "num:say", tagLabel: "saying big amounts", level: n > 1e6 ? 4 : 3, prompt: "Say this amount out loud", text: `$${n.toLocaleString("en-AU")}`, tip: `${sayNumber(n)} dollars` };
    const off = shuffle([n * 10, n + (n >= 10000 ? 1000 : 100), Math.round(n / 10), n + (n >= 100000 ? 10000 : 50)], rng).filter((x) => x !== n).slice(0, 3);
    return { ...base, skill: "accent", kind: "listen", id, card: `num:hear:${n}`, tag: "num:hear", tagLabel: "hearing big amounts", level: 3, prompt: "How much is it?", say: `The total is ${sayNumber(n)} dollars.`, options: shuffle([n, ...off].map((x) => `$${x.toLocaleString("en-AU")}`), rng), answer: `$${n.toLocaleString("en-AU")}`, why: `You say it: ${sayNumber(n)} dollars.` };
  }
  if (type === "percent") {
    const from = pick([20, 40, 60, 80, 120, 200], rng), up = pick([10, 25, 50, 75, 100, 200], rng);
    const to = Math.round((from * (100 + up)) / 100);
    const answer = up === 100 ? "doubled" : up === 200 ? "tripled" : up === 50 ? "grew by half" : `grew by ${up}%`;
    const pool = ["doubled", "tripled", "grew by half", "grew by 10%", "grew by 25%", "grew by 75%"].filter((x) => x !== answer);
    return { ...base, kind: "choice", id, card: `num:pct:${from}:${up}`, tag: "num:percent", tagLabel: "describing growth", level: 3, prompt: "Finish the sentence for your client", question: `Bookings went from ${from} to ${to}. "Your bookings ___."`, options: shuffle([answer, ...shuffle(pool, rng).slice(0, 3)], rng), answer, why: `${to} is ${from} plus ${up}%. Simple words such as "doubled" are easier to hear than numbers.` };
  }
  const rev = pick([10000, 20000, 40000, 50000, 80000, 100000], rng), pct = pick([10, 20, 25, 30, 40, 60], rng);
  const profit = (rev * pct) / 100, cost = rev - profit;
  const m = (x: number) => `$${x.toLocaleString("en-AU")}`;
  if (type === "margin") return { ...base, kind: "choice", id, card: `num:margin:${rev}:${pct}`, tag: "num:margin", tagLabel: "margin", level: 4, prompt: "Work out the margin", question: `Revenue is ${m(rev)} and costs are ${m(cost)}. The profit margin is…`, options: shuffle([pct, ...sample([...new Set([100 - pct, pct - 5, pct + 5, pct - 10, pct + 10])].filter((x) => x > 0 && x !== pct), 3, rng)].map((x) => `${x}%`), rng), answer: `${pct}%`, why: `Profit is ${m(profit)}. Divide it by revenue: ${pct}%. Say: "We keep ${pct} cents of every dollar."` };
  return { ...base, kind: "choice", id, card: `num:profit:${rev}:${pct}`, tag: "num:profit", tagLabel: "revenue and profit", level: 3, prompt: "Revenue, cost or profit?", question: `You billed clients ${m(rev)}. You spent ${m(cost)} to do the work. Your profit is…`, options: shuffle([profit, ...sample([...new Set([rev, cost, rev + cost, profit / 2])].filter((x) => x !== profit), 3, rng)].map(m), rng), answer: m(profit), why: "Revenue is everything that comes in. Profit is what is left after costs." };
}
