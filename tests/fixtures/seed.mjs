// A believable learner after two weeks, for screenshots and browser tests.
// Shape: src/store/state.ts. Use: localStorage.setItem("kooka-v1", JSON.stringify(sampleState()))
import { readFileSync } from "node:fs";
const pack = (n) => JSON.parse(readFileSync(new URL(`../../src/content/generated/${n}.json`, import.meta.url), "utf8"));
const DAY = 864e5;
const key = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

export function freshState(profile = {}) {
  const now = Date.now();
  return { v: 1, device: "test", createdAt: now, days: {}, ratings: {}, history: {}, rank: 0, cards: {}, attempts: [], tagNames: {}, talks: [], mistakes: [], lessons: {}, bosses: {}, exams: [], badges: {}, quests: {}, saved: {}, scripts: {}, dismissed: {}, settings: { at: now, value: { rate: 0.95, voice: null, hindi: true, sounds: false, theme: "light", dailyMinutes: 15, noMic: false, noAudio: false, timers: true } }, profile: { at: now, value: { onboarded: true, name: "Asha", role: "the founder", business: "Brightloop", city: "Melbourne", ...profile } } };
}
export function sampleState() {
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const now = Date.now(), s = freshState(), words = pack("words"), grammar = pack("grammar"), jargon = pack("jargon");
  const pool = [
    ...grammar.slice(0, 14).flatMap((g) => g.drills.slice(0, 5).map((d, i) => ({ card: `${g.id}:${i}`, tag: g.id, label: g.title, skill: g.group === "articles" ? "articles" : "grammar", kind: d.kind, level: d.level, p: g === grammar[0] || g === grammar[3] ? 0.35 : 0.8 }))),
    ...words.slice(0, 60).map((w) => ({ card: `${w.id}:syn`, tag: `tired:${w.replaces[0]}`, label: `better words than "${w.replaces[0]}"`, skill: "words", kind: "choice", level: w.level, p: 0.78 })),
    ...jargon.slice(0, 30).map((j) => ({ card: `${j.id}:mean`, tag: `jargon:${j.category}`, label: "AI words in plain English", skill: "simplify", kind: "choice", level: j.level, p: 0.85 })),
  ];
  let n = 0;
  for (let d = 13; d >= 0; d--) {
    if (d === 9) continue;
    const t0 = now - d * DAY - 3 * 36e5, day = key(t0); let xp = 0, right = 0, combo = 0;
    const items = 22 + Math.floor(rnd() * 18);
    for (let i = 0; i < items; i++) {
      const x = pool[Math.floor(rnd() * pool.length)], ok = rnd() < x.p; if (ok) { right++; combo++; } xp += ok ? 11 : 2;
      s.attempts.push({ id: `a${n++}`, at: t0 + i * 15000, card: x.card, tag: x.tag, skill: x.skill, kind: x.kind, game: ["daily", "quick-quiz", "article-arena"][i % 3], score: ok ? 1 : 0, ms: 3000 + rnd() * 7000, level: x.level });
      s.tagNames[x.tag] = x.label;
      const c = s.cards[x.card] ?? { due: 0, s: 1, d: 5, reps: 0, lapses: 0, state: 2, steps: 0, last: 0 };
      s.cards[x.card] = { ...c, reps: c.reps + 1, lapses: c.lapses + (ok ? 0 : 1), s: ok ? c.s * 2.6 : 1, last: t0, due: t0 + (ok ? c.s * 2.6 : 0.5) * DAY };
    }
    const talks = d % 2 ? 0 : 1;
    if (talks) s.talks.push({ id: `t${d}`, at: t0, game: "tick-talk", title: "Explain your best project", text: "so um we built a chatbot for a clinic and uh it is very good and it answers every enquiry in one minute", seconds: 48, wpm: 104 + (13 - d) * 2, fillersPerMin: 7 - (13 - d) * 0.25, tired: ["good", "very"], missed: ["Result with a number"], scores: { clarity: 55 + (13 - d), words: 52 + (13 - d), grammar: 60 + (13 - d), fluency: 48 + 2 * (13 - d), structure: 50 + (13 - d) }, overall: 53 + (13 - d) });
    s.days[day] = { test: { xp: xp + talks * 30, ms: items * 15000 + talks * 48000, items, right, talks, lessons: d % 3 === 0 ? 1 : 0, reviews: 6, combo: Math.min(12, combo), games: ["daily", "quick-quiz", "article-arena", ...(talks ? ["tick-talk"] : [])] } };
    s.history[day] = 1000 + Math.round((13 - d) * 6.5);
  }
  s.ratings = { articles: { r: 985, n: 90, at: now }, grammar: { r: 1060, n: 80, at: now }, words: { r: 1130, n: 120, at: now }, structure: { r: 1090, n: 40, at: now }, simplify: { r: 1150, n: 60, at: now }, money: { r: 1040, n: 20, at: now }, fluency: { r: 1075, n: 30, at: now }, accent: { r: 1045, n: 25, at: now } };
  ["hello-1", "hello-2", "hello-3", "hello-4", "small-words-1"].forEach((id, i) => (s.lessons[id] = { stars: (i % 3) + 1, best: 0.9, plays: 1, at: now - i * DAY }));
  s.mistakes = [{ id: "m1", at: now - DAY, wrong: "We built an useful tool.", right: "We built a useful tool.", why: "\"Useful\" starts with a \"y\" sound.", tag: "g-articles", source: "exercise" }, { id: "m2", at: now - 2 * DAY, wrong: "discuss about the plan", right: "discuss the plan", why: "\"Discuss\" already means \"talk about\".", tag: "g-prepositions", source: "talk" }];
  s.badges = { "streak-1": now - 9 * DAY, "items-1": now - 12 * DAY, "talks-1": now - 12 * DAY };
  s.profile.value = { ...s.profile.value, service: "AI assistants and websites", audience: "small clinics", problem: "missed calls", project: "an AI receptionist", solution: "answers calls after hours", result: "31 extra bookings in the first month", stack: "a voice model, their calendar and a dashboard", price: "$1,200 a month", vision: "give every small clinic a front desk that never sleeps", client: "Liam" };
  return s;
}
