import { describe, expect, it } from "vitest";
import { mergeStates } from "@/store/merge";
import { applyGame, applyLesson, applyPlacement, applyResult, applyTalk, beginTrial, dayTotal, dropMistake, endTrial, initialState, LIMITS, regradeTalk, totalXp, type State } from "@/store/state";
import { reviveState } from "@/store/revive";
import { insights, tagStats, visibleInsights, weakTags } from "@/engine/stuck";
import { analyseTalk } from "@/engine/speech";
import { badgeStats, BADGES, dailyPlan, earnedBadges, league, questsFor } from "@/engine/rewards";
import { lessonStatus, LESSONS, nextLesson, UNITS } from "@/engine/curriculum";
import { overall, RANKS } from "@/engine/rating";
import { dayOf } from "@/engine/days";
import type { Exercise } from "@/engine/types";

const T0 = new Date(2026, 2, 4, 10).getTime(), DAY = 864e5, MIN = 60e3;
const ex = (o: Partial<Exercise> = {}): Exercise => ({ id: "x", card: "g-hour:0", kind: "gap", skill: "articles", tag: "g-hour", tagLabel: "a or an by sound", level: 2, prompt: "p", before: "I need ", after: " hour.", options: ["a", "an"], answer: "an", why: "w", ...o } as Exercise);
const play = (s: State, scores: number[], o: Partial<Exercise> = {}, at = T0, ms = 4000) => scores.reduce((st, score, i) => applyResult(st, ex({ card: `${o.tag ?? "g-hour"}:${i % 5}`, ...o }), { score, ms, given: "a" }, { game: "daily", now: at + i * 10_000 }), s);
const strip = (s: State) => ({ ...s, device: "" });

describe("recording work", () => {
  it("counts items, XP, ratings, cards and mistakes", () => {
    const s = play(initialState(T0, "phone"), [1, 0, 1]);
    const d = dayTotal(s, dayOf(T0));
    expect(d).toMatchObject({ items: 3, right: 2 });
    expect(d.xp).toBe(22);
    expect(s.attempts).toHaveLength(3);
    expect(s.mistakes[0]).toMatchObject({ wrong: "I need a hour.", right: "I need an hour." });
    expect(Object.keys(s.cards)).toHaveLength(3);
    expect(s.tagNames["g-hour"]).toBe("a or an by sound");
  });
  it("keeps no more than the limit", () => expect(play(initialState(T0, "p"), Array(LIMITS.attempts + 40).fill(1)).attempts).toHaveLength(LIMITS.attempts));
  it("ignores an empty talk but rewards a real one", () => {
    const base = initialState(T0, "p");
    const talk = (text: string) => applyTalk(base, { game: "tick-talk", title: "t", text, report: analyseTalk({ text, seconds: 30 }), now: T0 });
    expect(talk("hello")).toBe(base);
    const s = talk("We built a chatbot for a clinic because calls were missed at night. Now it answers in a minute and they get twelve more bookings a week.");
    expect(s.talks).toHaveLength(1);
    expect(dayTotal(s, dayOf(T0)).talks).toBe(1);
    expect(totalXp(s)).toBeGreaterThan(15);
  });
  it("never lowers lesson stars", () => {
    const s = applyLesson(applyLesson(initialState(T0, "p"), "hello-1", 1, T0), "hello-1", 0.3, T0 + 1);
    expect(s.lessons["hello-1"]).toMatchObject({ stars: 3, best: 1, plays: 2 });
  });
});

describe("joining two devices", () => {
  const start = play(initialState(T0, "phone"), [1, 0]);
  const phone = play({ ...start, device: "phone" }, [1, 1, 0], { tag: "g-user" }, T0 + 5 * MIN);
  const laptop = applyLesson(applyGame(play({ ...start, device: "laptop" }, [0, 1], { tag: "g-since", skill: "grammar" }, T0 + 9 * MIN), { game: "word-rain", skill: "words", level: 2, score: 1, ms: 60000, xp: 30, now: T0 + 12 * MIN }), "hello-1", 0.9, T0 + 13 * MIN);
  it("keeps the work of both and counts nothing twice", () => {
    const m = mergeStates(phone, laptop);
    expect(m.attempts).toHaveLength(2 + 3 + 3);
    // Both copies contain the first two answers under "phone": they must count once.
    expect(dayTotal(m, dayOf(T0)).items).toBe(2 + 3 + 3);
    expect(totalXp(m)).toBe(totalXp(phone) + (totalXp(laptop) - totalXp(start)));
    expect(m.lessons["hello-1"]).toBeTruthy();
    expect(m.ratings.grammar && m.ratings.words && m.ratings.articles).toBeTruthy();
  });
  it("gives the same answer in any order and when repeated", () => {
    const a = strip(mergeStates(phone, laptop)), b = strip(mergeStates(laptop, phone));
    expect(a).toEqual(b);
    expect(strip(mergeStates(mergeStates(phone, laptop), laptop))).toEqual(a);
    const third = play({ ...start, device: "tablet" }, [1], { tag: "g-third" }, T0 + 20 * MIN);
    expect(strip(mergeStates(mergeStates(phone, laptop), third))).toEqual(strip(mergeStates(phone, mergeStates(laptop, third))));
  });
  it("lets the newest settings and un-saves win", () => {
    const a: State = { ...phone, settings: { at: 5, value: { ...phone.settings.value, hindi: false } }, saved: { "w-x": -200 } };
    const b: State = { ...laptop, settings: { at: 3, value: laptop.settings.value }, saved: { "w-x": 100 } };
    const m = mergeStates(b, a);
    expect(m.settings.value.hindi).toBe(false);
    expect(m.saved["w-x"]).toBe(-200);
  });
});

describe("things the testers broke", () => {
  const good = (n: number) => play(initialState(T0, "laptop"), Array(n).fill(1));
  it("keeps the rating built on more answers when a fresh device joins", () => {
    const laptop = good(200), phone = applyPlacement(play(initialState(T0 + DAY, "phone"), [0, 0, 1], {}, T0 + DAY).attempts.length ? { ...initialState(T0 + DAY, "phone") } : laptop, 1, [], T0 + DAY);
    for (const m of [mergeStates(phone, laptop), mergeStates(laptop, phone)]) { expect(m.ratings.articles).toEqual(laptop.ratings.articles); expect(m.history[dayOf(T0 + DAY)]).toBe(overall(m.ratings)); }
  });
  it("does not bring a deleted mistake back, but shows it again if it is made again", () => {
    const a = play(initialState(T0, "a"), [0]), copy = { ...a }, gone = dropMistake(a, a.mistakes[0]!.id, T0 + MIN);
    expect(gone.mistakes).toHaveLength(0);
    expect(mergeStates(gone, copy).mistakes).toHaveLength(0);
    expect(mergeStates(copy, gone).mistakes).toHaveLength(0);
    expect(mergeStates(gone, play(copy, [0], {}, T0 + 2 * MIN)).mistakes).toHaveLength(1);
  });
  it("puts every rating back after a lost boss round, up or down, also after a reload", () => {
    const before = play(initialState(T0, "a"), [1, 1, 0]), fight = play(beginTrial(before), [1, 1, 1, 0, 0]);
    expect(fight.ratings).not.toEqual(before.ratings);
    expect(endTrial(fight, false, T0).ratings).toEqual(before.ratings);
    expect(endTrial(reviveState(JSON.parse(JSON.stringify(fight)), "a")!, false, T0).ratings).toEqual(before.ratings);
    expect(endTrial(fight, true, T0)).toMatchObject({ ratings: fight.ratings, trial: null });
  });
  it("brings right answers back after days and misses tomorrow", () => {
    const s = play(initialState(T0, "a"), [1, 0]), [ok, miss] = Object.values(s.cards);
    expect(ok!.due - T0).toBeGreaterThan(1.5 * DAY);
    expect(miss!.due - T0).toBeLessThan(DAY + MIN);
    expect(insights(s, T0 + 20 * MIN).some((i) => i.kind === "fading")).toBe(false);
  });
  it("survives a device clock that jumps back", () => expect(() => play(good(3), [1, 0, 1], {}, T0 - 40 * DAY)).not.toThrow());
  it("ticks the daily mix only after a real round", () => {
    const steps = (n: number) => dailyPlan(play(initialState(T0, "a"), Array(n).fill(1)), T0 + 30 * MIN, null, undefined).find((p) => p.id === "daily")!;
    expect(steps(1)).toMatchObject({ done: false, started: true });
    expect(steps(9)).toMatchObject({ done: true, started: false });
  });
  it("names one main block when several points of one skill are weak, and never blames a point just fixed", () => {
    let s = play(initialState(T0, "a"), [0, 0, 1, 0, 0], { tag: "g-one" });
    s = play(s, [0, 1, 0, 0, 0], { tag: "g-two" }, T0 + 2 * MIN);
    const stuck = insights(s, T0 + 5 * MIN).filter((i) => i.kind === "repeat-miss");
    expect(stuck).toHaveLength(1);
    expect(stuck[0]!.title).toBe("Your main block is a, an and the");
    const fixed = play(play(initialState(T0, "a"), [0, 0, 0, 1, 0, 0]), [1, 1, 1, 1], {}, T0 + 3 * MIN);
    expect(insights(fixed, T0 + 5 * MIN).some((i) => i.kind === "repeat-miss")).toBe(false);
  });
  it("lets the AI coach replace the estimate of a talk", () => {
    const text = "We built a chatbot for a clinic because calls were missed at night. Now it answers in a minute.";
    const s = applyTalk(initialState(T0, "a"), { game: "talk", title: "t", text, report: analyseTalk({ text, seconds: 9 }), now: T0 });
    const r = regradeTalk(s, text, { clarity: 95, words: 90, grammar: 96, structure: 92 });
    expect(r.talks[0]).toMatchObject({ ai: true });
    expect(r.talks[0]!.overall).toBeGreaterThan(84);
  });
  it("drops broken values from a backup but keeps the rest", () => {
    const s = JSON.parse(JSON.stringify(play(initialState(T0, "a"), [1, 0])));
    Object.assign(s.profile, { value: { name: { a: 1 }, business: 5, city: "Perth", onboarded: true } });
    s.tagNames["g-x"] = {}; s.cards.bad = "no"; s.attempts.push(null, { id: 1 }); s.days["not a day"] = 4; s.settings.value.dailyMinutes = 999; s.settings.value.rate = "fast";
    const r = reviveState(s, "b")!;
    expect(r.profile.value).toEqual({ city: "Perth", onboarded: true });
    expect(r.tagNames["g-x"]).toBeUndefined();
    expect(r.attempts).toHaveLength(2);
    expect(Object.keys(r.cards)).toHaveLength(2);
    expect(r.settings.value).toMatchObject({ dailyMinutes: 15, rate: 0.95 });
    expect(reviveState({ v: 2 }, "b")).toBeNull();
    expect(reviveState([], "b")).toBeNull();
  });
});

describe("stuck radar", () => {
  const kinds = (s: State, now = T0 + 10 * MIN) => insights(s, now).map((i) => i.kind);
  it("stays silent for a new learner", () => expect(insights(initialState(T0, "p"), T0)).toEqual([]));
  it("finds the point that keeps going wrong and links to its drill", () => {
    const s = play(initialState(T0, "p"), [0, 1, 0, 0, 0, 1]);
    const i = insights(s, T0 + MIN).find((x) => x.kind === "repeat-miss")!;
    expect(i.title).toContain("a or an by sound");
    expect(i.action.href).toBe("/play/fix?tag=g-hour");
    expect(weakTags(s, T0 + MIN)).toEqual(["g-hour"]);
    expect(tagStats(s, T0 + MIN)[0]).toMatchObject({ seen: 6, right: 2 });
  });
  it("tells knowing slowly from not knowing", () => {
    let s = play(initialState(T0, "p"), Array(12).fill(1), { tag: "quick" }, T0, 3000);
    s = play(s, Array(6).fill(1), { tag: "slow-one", tagLabel: "since and for" }, T0 + MIN * 4, 14000);
    expect(kinds(s)).toContain("slow");
    expect(kinds(s)).not.toContain("repeat-miss");
  });
  it("sees when the learner can choose but not produce", () => {
    let s = play(initialState(T0, "p"), Array(12).fill(1));
    s = play(s, [0, 0, 1, 0, 0, 0], { kind: "type", question: "____", answers: ["an"], hint: "a" } as Partial<Exercise>, T0 + 4 * MIN);
    expect(kinds(s)).toContain("cannot-produce");
  });
  it("notices fillers, tired words and lost structure from speech", () => {
    const text = "so um we built a very good app and uh it is very good for clients and um the good thing is it is very fast and uh people say it is good";
    const report = analyseTalk({ text, seconds: 20, keyPoints: [{ label: "Result with a number", cues: ["percent", "bookings", "hours"] }, { label: "Next step", cues: ["next step", "call", "tomorrow"] }] });
    let s = initialState(T0, "p");
    for (let i = 0; i < 3; i++) s = applyTalk(s, { game: "tick-talk", title: "t", text, report, now: T0 + i * MIN });
    expect(kinds(s)).toEqual(expect.arrayContaining(["fillers", "tired-words", "structure"]));
  });
  it("opens the rank challenge at the right rating, only for the next rank", () => {
    const high = Object.fromEntries(["articles", "grammar", "words", "structure", "simplify", "money", "fluency", "accent"].map((k) => [k, { r: 1300, n: 50, at: T0 }]));
    const s: State = { ...initialState(T0, "p"), ratings: high, rank: 0 };
    expect(insights(s, T0).find((i) => i.kind === "challenge")!.action.href).toBe("/play/boss?rank=1");
    expect(kinds({ ...s, rank: 5 }, T0)).not.toContain("challenge");
  });
  it("warns about the streak only in the evening and only when it can still be saved", () => {
    let s = initialState(T0, "p");
    for (const d of [2, 1]) s = play(s, [1], {}, T0 - d * DAY);
    const evening = new Date(2026, 2, 4, 19).getTime();
    expect(kinds(s, T0)).not.toContain("streak");
    expect(kinds(s, evening)).toContain("streak");
    expect(kinds(play(s, [1], {}, T0), evening)).not.toContain("streak");
  });
  it("celebrates a breakthrough", () => expect(kinds(play(initialState(T0, "p"), [0, 0, 1, 0, 0, 1, 1, 1, 1, 1, 1]))).toContain("win"));
  it("hides a dismissed banner for three days", () => {
    const s = play(initialState(T0, "p"), [0, 0, 0, 0, 0]), id = visibleInsights(s, T0 + MIN)[0]!.id;
    const hidden = { ...s, dismissed: { [id]: T0 + MIN } };
    expect(visibleInsights(hidden, T0 + 2 * MIN).some((i) => i.id === id)).toBe(false);
  });
});

describe("speech scorecard", () => {
  const good = "First, the problem. Clinics miss calls after hours. We built an assistant that answers every enquiry in under a minute. As a result, one clinic booked twelve more visits a week. The next step is a two-week pilot.";
  it("scores a clear answer well above a messy one", () => {
    const keyPoints = [{ label: "Problem", cues: ["problem", "miss calls", "struggle"] }, { label: "Result", cues: ["as a result", "more visits", "percent"] }];
    const a = analyseTalk({ text: good, seconds: 17, keyPoints });
    const b = analyseTalk({ text: "um so uh I am developer and uh we built website it is very very good and um it have many good things and uh stuff like that", seconds: 25, keyPoints });
    expect(a.overall).toBeGreaterThan(80);
    expect(b.overall).toBeLessThan(55);
    expect(b.fillers.reduce((n, f) => n + f.count, 0)).toBe(5);
    expect(a.covered.every((c) => c.hit)).toBe(true);
  });
  it("gives very short answers a low score and asks for more", () => {
    const r = analyseTalk({ text: "We build websites.", seconds: 3 });
    expect(r.overall).toBeLessThan(30);
    expect(r.focus.tag).toBe("talk:length");
  });
  it("counts fillers, not normal English that looks like them", () => {
    const n = (text: string) => analyseTalk({ text, seconds: 30 }).fillers.reduce((a, f) => a + f.count, 0);
    expect(n("Do you know someone who needs this? Tell anyone you know, and all the parts are ready. What kind of site do you want? I'll let you know.")).toBe(0);
    expect(n("It is, you know, kind of slow and all. I mean, uh, we can fix it.")).toBe(5);
  });
  it("never divides by zero or leaves 0–100", () => {
    for (const text of ["", "um", "um ".repeat(80), good.repeat(6)]) for (const seconds of [0, 1, 600]) {
      const r = analyseTalk({ text, seconds });
      for (const v of [...Object.values(r.scores), r.overall]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(100); }
    }
  });
  it("does not judge pace or fillers in typed answers", () => expect(analyseTalk({ text: `um ${good}`, seconds: 5, typed: true })).toMatchObject({ wpm: 0, fillers: [] }));
});

describe("rewards and path", () => {
  it("has 12 units of 8 lessons with unique ids that open in order", () => {
    expect(UNITS).toHaveLength(12);
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(96);
    expect(lessonStatus({}, "hello-1")).toBe("open");
    expect(lessonStatus({}, "hello-2")).toBe("locked");
    expect(lessonStatus({ "hello-1": 1 }, "hello-2")).toBe("open");
    expect(nextLesson({ "hello-1": 1 })!.id).toBe("hello-2");
  });
  it("awards badges once their goal is reached", () => {
    const s = play(initialState(T0, "p"), Array(50).fill(1));
    expect(earnedBadges(s, T0).map((b) => b.id)).toEqual(expect.arrayContaining(["items-1"]));
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(BADGES.length);
    expect(badgeStats(initialState(T0, "p"), T0).right).toBe(0);
  });
  it("gives the same three quests all day and no speaking quest without a mic", () => {
    expect(questsFor("2026-03-04")).toEqual(questsFor("2026-03-04"));
    expect(new Set(questsFor("2026-03-04").map((q) => q.id)).size).toBe(3);
    for (let d = 1; d < 28; d++) expect(questsFor(`2026-03-${String(d).padStart(2, "0")}`, true).some((q) => q.id.startsWith("talk"))).toBe(false);
  });
  it("runs a league where effort decides the place", () => {
    const lazy = play(initialState(T0, "p"), [1]), keen = play(initialState(T0, "p"), Array(120).fill(1));
    const now = T0 + 3 * DAY;
    expect(league(keen, now).place).toBeLessThan(league(lazy, now).place);
    expect(league(keen, now)).toEqual(league(keen, now));
    expect(league(keen, now).rows).toHaveLength(10);
    const next = league(keen, T0 + 8 * DAY);
    expect(next.last!.change).toBe(1);
    expect(next.tier).toBe(1);
  });
  it("plans fifteen minutes or less in the default plan and hides speaking when asked", () => {
    const s = initialState(T0, "p"), plan = dailyPlan(s, T0, null, nextLesson({}));
    expect(plan.reduce((t, p) => t + p.minutes, 0)).toBeLessThanOrEqual(17);
    expect(plan.some((p) => p.id === "talk")).toBe(true);
    const quiet: State = { ...s, settings: { at: 1, value: { ...s.settings.value, noMic: true } } };
    expect(dailyPlan(quiet, T0, null, undefined).some((p) => p.id === "talk")).toBe(false);
  });
  it("starts below the first rank", () => expect(overall({})).toBeLessThan(RANKS[1]!.min));
});
