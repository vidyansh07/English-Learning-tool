/** Badges, daily quests and the weekly league. All worked out from the learner's own numbers. */
import type { State } from "@/store/state";
import { activeDays, dayTotal, totalXp } from "@/store/state";
import { addDays, dayOf, streak, weekOf, type Day } from "./days";
import { overall, RANKS } from "./rating";
import { strength } from "./srs";
import { sample, seeded } from "./random";
import { UNITS } from "./curriculum";
import { GAMES } from "./games";

/* ---------- Badges ---------- */
export interface BadgeStats { xp: number; days: number; best: number; items: number; right: number; talks: number; talkMin: number; locked: number; units: number; lessons: number; stars: number; bosses: number; exams: number; examBest: number; combo: number; games: number; rating: number; rank: number; cleanTalks: number; mistakes: number; saved: number; bestTalk: number }
export interface Badge { id: string; title: string; how: string; icon: string; value: (b: BadgeStats) => number; goal: number }

const tier = (id: string, icon: string, value: Badge["value"], list: [number, string, string][]): Badge[] => list.map(([goal, title, how], i) => ({ id: `${id}-${i + 1}`, icon, value, goal, title, how }));
export const BADGES: Badge[] = [
  ...tier("streak", "flame", (b) => b.best, [[3, "Warm-up", "Practise 3 days in a row"], [7, "Full week", "Practise 7 days in a row"], [21, "New habit", "Practise 21 days in a row"], [60, "Part of you", "Practise 60 days in a row"], [120, "Unstoppable", "Practise 120 days in a row"]]),
  ...tier("items", "target", (b) => b.items, [[50, "First fifty", "Answer 50 questions"], [500, "Five hundred", "Answer 500 questions"], [2500, "Deep practice", "Answer 2,500 questions"], [10000, "Ten thousand", "Answer 10,000 questions"]]),
  ...tier("locked", "lock", (b) => b.locked, [[10, "Ten locked in", "Lock 10 items into long-term memory"], [100, "Hundred club", "Lock in 100 items"], [500, "Walking dictionary", "Lock in 500 items"], [1500, "It lives in you", "Lock in 1,500 items"]]),
  ...tier("talks", "mic", (b) => b.talks, [[1, "First words", "Finish one speaking task"], [10, "Finding a voice", "Finish 10 speaking tasks"], [50, "Always talking", "Finish 50 speaking tasks"], [200, "On air", "Finish 200 speaking tasks"]]),
  ...tier("minutes", "clock", (b) => b.talkMin, [[10, "Ten minutes aloud", "Speak for 10 minutes in total"], [60, "An hour aloud", "Speak for an hour in total"], [300, "Five hours aloud", "Speak for five hours in total"]]),
  ...tier("clean", "sparkle", (b) => b.cleanTalks, [[1, "Clean take", "Speak 30 seconds with no fillers"], [10, "Smooth operator", "Do it 10 times"], [40, "Radio ready", "Do it 40 times"]]),
  ...tier("talkscore", "star", (b) => b.bestTalk, [[70, "Solid answer", "Score 70 in a talk"], [80, "Easy to follow", "Score 80 in a talk"], [90, "Client-ready", "Score 90 with the AI coach checking"]]),
  ...tier("units", "map", (b) => b.units, [[1, "Unit one done", "Finish a unit"], [4, "On the road", "Finish 4 units"], [8, "Far from home", "Finish 8 units"], [12, "End of the path", "Finish all 12 units"]]),
  ...tier("stars", "star", (b) => b.stars, [[15, "Star catcher", "Collect 15 lesson stars"], [75, "Southern sky", "Collect 75 lesson stars"], [200, "Milky Way", "Collect 200 lesson stars"]]),
  ...tier("bosses", "shield", (b) => b.bosses, [[1, "Stood your ground", "Win over one boss client"], [6, "Hard to rattle", "Win over 6 boss clients"], [15, "Bring them all", "Win over 15 boss clients"]]),
  ...tier("combo", "bolt", (b) => b.combo, [[10, "Ten in a row", "Get 10 right in a row"], [25, "In the zone", "Get 25 right in a row"], [50, "Flawless", "Get 50 right in a row"]]),
  ...tier("games", "grid", (b) => b.games, [[5, "Curious", "Try 5 different games"], [15, "Explorer", "Try 15 different games"], [30, "Seen it all", "Try 30 different games"]]),
  ...tier("rank", "medal", (b) => b.rank, RANKS.slice(1).map((r) => [r.index, r.name, `Win the ${r.name} challenge`] as [number, string, string])),
  ...tier("exam", "paper", (b) => b.exams, [[1, "Test taken", "Finish the Business Speaking Test"], [5, "Test regular", "Finish it 5 times"]]),
  ...tier("examscore", "paper", (b) => b.examBest, [[65, "Passed well", "Score 65 in the test"], [80, "Top of the class", "Score 80 in the test"]]),
  ...tier("saved", "heart", (b) => b.saved, [[10, "Collector", "Save 10 phrases or words"], [50, "Library card", "Save 50 phrases or words"]]),
  ...tier("xp", "gem", (b) => b.xp, [[1000, "First thousand", "Earn 1,000 XP"], [10000, "Ten thousand", "Earn 10,000 XP"], [50000, "Legend of the bush", "Earn 50,000 XP"]]),
];

export function badgeStats(s: State, now: number): BadgeStats {
  const totals = Object.keys(s.days).map((d) => dayTotal(s, d));
  const sum = (f: (t: (typeof totals)[number]) => number) => totals.reduce((a, t) => a + f(t), 0);
  return {
    xp: totalXp(s), days: activeDays(s).length, best: streak(activeDays(s), dayOf(now)).best, items: sum((t) => t.items), right: sum((t) => t.right), talks: sum((t) => t.talks),
    talkMin: Math.floor(sum((t) => t.talkMs) / 60e3), locked: Object.values(s.cards).filter((c) => strength(c) === "locked").length,
    units: UNITS.filter((u) => u.lessons.every((l) => l.id in s.lessons)).length, lessons: Object.keys(s.lessons).length, stars: Object.values(s.lessons).reduce((a, l) => a + l.stars, 0),
    bosses: Object.keys(s.bosses).length, exams: s.exams.filter((e) => !e.ai).length, examBest: Math.max(0, ...s.exams.map((e) => e.overall)), combo: Math.max(0, ...totals.map((t) => t.combo)),
    games: new Set(totals.flatMap((t) => t.games)).size, rating: overall(s.ratings), rank: s.rank, cleanTalks: sum((t) => t.clean),
    mistakes: s.mistakes.length, saved: Object.values(s.saved).filter((x) => x > 0).length, bestTalk: Math.max(0, ...s.talks.map((t) => t.overall)),
  };
}
export const earnedBadges = (s: State, now: number) => { const b = badgeStats(s, now); return BADGES.filter((x) => x.value(b) >= x.goal); };

/* ---------- Quests ---------- */
export interface Quest { id: string; title: string; goal: number; xp: number; href: string; value: (s: State, day: Day) => number }
const T = (f: (t: ReturnType<typeof dayTotal>) => number) => (s: State, d: Day) => f(dayTotal(s, d));
const EASY: Quest[] = [
  { id: "right15", title: "Get 15 answers right", goal: 15, xp: 20, href: "/play/quick-quiz", value: T((t) => t.right) },
  { id: "lesson1", title: "Finish a lesson on the path", goal: 1, xp: 20, href: "/path", value: T((t) => t.lessons) },
  { id: "review10", title: "Review 10 fading items", goal: 10, xp: 20, href: "/play/review", value: T((t) => t.reviews) },
  { id: "min10", title: "Practise for 10 minutes", goal: 10, xp: 20, href: "/play/daily", value: T((t) => Math.floor(t.ms / 60e3)) },
];
const SPEAK: Quest[] = [
  { id: "talk1", title: "Finish a speaking task", goal: 1, xp: 25, href: "/play/tick-talk", value: T((t) => t.talks) },
  { id: "talk60", title: "Speak for 90 seconds in total", goal: 90, xp: 30, href: "/talk", value: (s, d) => s.talks.filter((t) => dayOf(t.at) === d).reduce((a, t) => a + t.seconds, 0) },
  { id: "talk70", title: "Score 70 in a talk", goal: 70, xp: 30, href: "/play/pitch-spinner", value: (s, d) => Math.max(0, ...s.talks.filter((t) => dayOf(t.at) === d).map((t) => t.overall)) },
];
const HARD: Quest[] = [
  { id: "combo8", title: "Get 8 right in a row", goal: 8, xp: 25, href: "/play/speed-round", value: T((t) => t.combo) },
  { id: "games3", title: "Play 3 different games", goal: 3, xp: 25, href: "/play", value: T((t) => t.games.filter((g) => !["placement", "library", "phrases"].includes(g)).length) },
  { id: "xp250", title: "Earn 250 XP today", goal: 250, xp: 35, href: "/play", value: T((t) => t.xp) },
  { id: "articles10", title: "Get 10 a / an / the answers right", goal: 10, xp: 25, href: "/play/article-arena", value: (s, d) => s.attempts.filter((a) => a.skill === "articles" && a.score >= 0.8 && dayOf(a.at) === d).length },
];
/** Three quests a day: one easy, one speaking, one harder. The same on every device. */
export function questsFor(day: Day, noMic = false): Quest[] {
  const rng = seeded(`quest:${day}`);
  const [a, b, c] = [sample(EASY, 2, rng), sample(SPEAK, 1, rng), sample(HARD, 1, rng)];
  return noMic ? [...a, ...c] : [a[0]!, b[0]!, c[0]!];
}

/* ---------- League ---------- */
export interface Rival { id: string; name: string; animal: string; xp: number; you?: boolean }
export const TIERS = ["Creek", "River", "Reef", "Outback", "Summit"] as const;
const RIVALS = [["Koa", "koala"], ["Emmy", "emu"], ["Quokk", "quokka"], ["Poss", "possum"], ["Gala", "galah"], ["Goose", "goanna"], ["Dash", "dingo"], ["Pip", "penguin"], ["Bilba", "bilby"], ["Coco", "cockatoo"], ["Num", "numbat"], ["Snap", "crocodile"]] as const;
const weekXp = (s: State, week: Day) => Array.from({ length: 7 }, (_, i) => dayTotal(s, addDays(week, i)).xp).reduce((a, b) => a + b, 0);

/** Practice bots, not real people. Their pace follows your own recent weeks, so the race stays close. */
function table(s: State, week: Day, tier: number, elapsed: number): Rival[] {
  const past = [1, 2, 3].map((n) => weekXp(s, addDays(week, -7 * n))).filter((x) => x > 0);
  const base = Math.max(350, past.length ? past.reduce((a, b) => a + b, 0) / past.length : 700) * (0.85 + tier * 0.08);
  const rng = seeded(`league:${week}:${tier}`);
  const bots = sample(RIVALS, 9, rng).map(([name, animal], i): Rival => {
    const strengthOf = 0.35 + (i / 8) * 0.95 + rng() * 0.12, start = rng() * 0.12, wobble = 0.85 + rng() * 0.3;
    return { id: animal, name, animal, xp: Math.round(base * strengthOf * Math.min(1, Math.max(0, elapsed - start * (1 - elapsed)) ** wobble) / 5) * 5 };
  });
  return [...bots, { id: "you", name: s.profile.value.name?.trim() || "You", animal: "kookaburra", xp: weekXp(s, week), you: true }].sort((a, b) => b.xp - a.xp || (a.you ? -1 : b.you ? 1 : 0));
}
export interface League { tier: number; week: Day; daysLeft: number; rows: Rival[]; place: number; last?: { place: number; change: -1 | 0 | 1 } }
export function league(s: State, now: number): League {
  const today = dayOf(now), week = weekOf(today), first = Object.keys(s.days).sort()[0];
  let tier = 0, last: League["last"];
  if (first) for (let w = weekOf(first); w < week; w = addDays(w, 7)) {
    const place = table(s, w, tier, 1).findIndex((r) => r.you) + 1;
    const change = place <= 3 && weekXp(s, w) > 0 && tier < TIERS.length - 1 ? 1 : place >= 9 && tier > 0 ? -1 : 0;
    tier += change; last = { place, change };
  }
  const [y, m, d] = week.split("-").map(Number);
  const elapsed = Math.min(1, Math.max(0, (now - new Date(y!, m! - 1, d!).getTime()) / (7 * 864e5)));
  const rows = table(s, week, tier, elapsed);
  return { tier, week, daysLeft: Math.max(0, Math.ceil(7 * (1 - elapsed))), rows, place: rows.findIndex((r) => r.you) + 1, last };
}

/* ---------- Daily plan ---------- */
export interface PlanStep { id: string; title: string; why: string; minutes: number; href: string; done: boolean; /** Begun today but not finished. */ started?: boolean; coach: "kooka" | "quill" | "platy" | "wombat" | "lyra" | "roo" }
const GAME_OF_DAY = GAMES.filter((g) => !["boss", "role-play", "survival", "brain-lock", "story-retell"].includes(g.id));
export function dailyPlan(s: State, now: number, weak: { tag: string; label: string } | null, next: { id: string; title: string; unit: { title: string } } | undefined): PlanStep[] {
  const today = dayOf(now), t = dayTotal(s, today), { dailyMinutes: min, noMic, noAudio } = s.settings.value;
  const pool = GAME_OF_DAY.filter((g) => !(noMic && g.mic) && !(noAudio && g.audio));
  const game = sample(pool.filter((g) => !g.mic), 1, seeded(`game:${today}`))[0]!;
  const talk = sample(["tick-talk", "pitch-spinner", "jargon-taboo", "three-listeners", "filler-free"], 1, seeded(`talk:${today}`))[0]!;
  const due = Object.values(s.cards).filter((c) => c.due <= now).length;
  const played = (id: string) => t.games.includes(id);
  // One answer is not a round: a phone call after question one must not tick the step.
  const answers = (id: string) => s.attempts.filter((a) => a.game === id && dayOf(a.at) === today).length;
  const round = (id: string, need: number) => ({ done: answers(id) >= need, started: answers(id) > 0 && answers(id) < need });
  const steps: PlanStep[] = [{ id: "daily", title: "Daily mix", why: due ? `${Math.min(due, 20)} items to refresh, plus new ones at your level` : "New words, grammar and phrases at your level", minutes: min === 5 ? 3 : 5, href: "/play/daily", ...round("daily", 8), coach: "platy" }];
  if (min >= 15 && next) steps.push({ id: "lesson", title: next.title, why: `Next on your path: ${next.unit.title}`, minutes: 4, href: `/lesson/${next.id}`, done: t.lessons > 0, coach: "kooka" });
  if (min >= 15) steps.push(weak ? { id: "weak", title: `Fix: ${weak.label}`, why: "Your weakest point right now", minutes: 3, href: `/play/fix?tag=${encodeURIComponent(weak.tag)}`, ...round("fix", 4), coach: "quill" } : { id: "game", title: game.title, why: game.blurb, minutes: game.minutes, href: `/play/${game.id}`, ...(game.type === "queue" ? round(game.id, Math.min(5, game.count ?? 5)) : { done: played(game.id) }), coach: game.coach });
  if (!noMic) steps.push({ id: "talk", title: GAMES.find((g) => g.id === talk)!.title, why: "Your voice, turned into text and scored", minutes: 3, href: `/play/${talk}`, done: t.talks > 0, coach: "roo" });
  if (min >= 30) steps.push({ id: "client", title: "Client Chat", why: "Choose your words with a practice client", minutes: 5, href: "/play/client-chat", done: played("client-chat"), coach: "kooka" });
  if (min >= 30 && !noAudio) steps.push({ id: "listen", title: "Hands-free listening", why: "Phrases on repeat while you walk or cook", minutes: 8, href: "/listen", done: played("listen"), coach: "lyra" });
  if (min >= 60) steps.push({ id: "exam", title: "Business Speaking Test", why: "Five parts, one honest score", minutes: 12, href: "/exam", done: played("exam"), coach: "roo" });
  return steps;
}
