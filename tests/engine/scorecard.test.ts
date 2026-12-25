import { describe, expect, it } from "vitest";
import { analyseTalk, QUICK_CHECK } from "@/engine/speech";
import { checkGrammar } from "@/engine/grammar-check";

/** Transcripts as speech-to-text returns them. `rank` is a teacher's judgement: 1 weak … 4 excellent. */
const TALKS: { rank: 1 | 2 | 3 | 4; seconds: number; text: string }[] = [
  { rank: 1, seconds: 22, text: "table water monkey running blue seven computer yesterday mango chair phone green happy river window paper cloud engine spoon yellow garden train" },
  { rank: 1, seconds: 30, text: "yesterday I go to client office and I show demo of AI agent he like it and he ask price I say 500 dollar he agree and we start work next week my team make this agent in two week and customer is happy" },
  { rank: 1, seconds: 32, text: "we make website for clinic and client is happy because he not miss call now before he miss many call and patient go other clinic now machine take call and give time and client money is coming more" },
  { rank: 1, seconds: 28, text: "um so uh I am having company of AI since three years and uh we are making the chatbot it help client and um they getting more booking and uh it is very very good" },
  { rank: 2, seconds: 30, text: "I guess maybe we can do something for you but I am not sure hopefully it will work and I will try my best somehow and just wanted to say that maybe we can start next month if it is okay for you" },
  { rank: 2, seconds: 30, text: "so we have a good product it is a good tool for good clients and the thing is it does many things like booking and calls and things like that and it is really really good for them" },
  { rank: 3, seconds: 30, text: "hi I'm Rahul I run a small AI company here in Melbourne many clinics miss calls after six o'clock and lose patients so we make an assistant that answers the phone and books the appointment one clinic got 31 more bookings last month what about you" },
  { rank: 3, seconds: 30, text: "clinics lose bookings because nobody answers at night so we built an assistant that picks up the phone it books the visit and sends a text one clinic told us they booked twelve more visits in the first month" },
  { rank: 4, seconds: 38, text: "small clinics lose patients every evening because nobody picks up the phone we built an assistant that answers in seconds and books straight into their calendar in the first month one clinic in Geelong filled thirty one empty appointments and the front desk went home on time the next step is a two week pilot with one phone line can we start on monday" },
  { rank: 4, seconds: 36, text: "first the problem your team spends six hours a week copying orders by hand second our answer a small workflow reads each order and fills in the form third the result you get those hours back and mistakes drop because nobody types the same number twice if that sounds useful let's test it with ten orders on thursday" },
];
const score = (t: (typeof TALKS)[number]) => analyseTalk(t).overall;

describe("free scorecard", () => {
  it("puts talks in the order a teacher would", () => {
    const by = (r: number) => TALKS.filter((t) => t.rank === r).map(score), line = [1, 2, 3, 4].map((r) => `${r}: ${by(r).join(" ")}`).join(" | ");
    expect(Math.max(...by(1)), line).toBeLessThan(Math.min(...by(3)));
    expect(Math.max(...by(1)), line).toBeLessThan(60);
    expect(Math.min(...by(3)), line).toBeGreaterThanOrEqual(62);
    expect(Math.min(...by(4)), line).toBeGreaterThanOrEqual(72);
    expect(Math.max(...by(2)), line).toBeLessThan(Math.min(...by(4)));
  });
  it("never claims client-ready or perfect grammar without the AI coach", () => {
    for (const t of TALKS) { const r = analyseTalk(t); expect(r.overall).toBeLessThanOrEqual(QUICK_CHECK.overall); expect(r.scores.grammar).toBeLessThanOrEqual(QUICK_CHECK.grammar); }
  });
  it("gives advice that fits", () => {
    const focus = (i: number) => analyseTalk(TALKS[i]!).focus;
    expect(focus(0).title).toBe("Use full sentences");
    expect(focus(1).title).toMatch(/^Fix/);
    expect(focus(4).tag).toBe("talk:unsure");
    expect(focus(8).tag).toBe("talk:polish");
    for (const t of TALKS) expect(analyseTalk(t).focus.detail).not.toMatch(/\b1 times|undefined/);
  });
  it("hears a point said in the learner's own words", () => {
    const keyPoints = [{ label: "Show the problem", cues: ["the problem is"] }, { label: "Give one example", cues: ["one client"] }, { label: "Share the result", cues: ["the result was"] }];
    expect(analyseTalk({ ...TALKS[6]!, keyPoints }).covered.every((c) => c.hit)).toBe(true);
    expect(analyseTalk({ text: "I like pizza and I went home and then I slept for a while because I was tired and it was dark outside", seconds: 12, keyPoints }).overall).toBeLessThanOrEqual(50);
  });
  it.each([
    ["I am having my company since 2020", "I have had my company since 2020"],
    ["we are using it since three years", "we have been using it for three years"],
    ["he not miss calls now", "he doesn't miss calls now"],
    ["yesterday I go to the office", "yesterday I went to the office"],
    ["it pick up the phone", "it picks up the phone"],
    ["they getting more calls", "they are getting more calls"],
    ["it takes two week", "it takes two weeks"],
    ["we did made a chatbot", "we made a chatbot"],
    ["we make website for a clinic", "we make a website for a clinic"],
  ])("%s", (wrong, right) => { const c = checkGrammar(wrong); let out = wrong; for (const x of [...c].reverse()) out = out.slice(0, x.index) + x.right + out.slice(x.index + x.wrong.length); expect(out).toBe(right); });
  it.each([
    "they were losing calls because the phone was busy so we added a second line",
    "he left because the price was too high so we changed the plan",
    "we are talking to a new client since you asked",
    "what we did made sense to them",
    "does he like it or not",
    "it was a two week trial with one team",
    "we met them two weeks ago and they said yes",
    "thanks for them asking about it",
  ])("stays quiet: %s", (ok) => expect(checkGrammar(ok).map((c) => `${c.wrong} → ${c.right}`)).toEqual([]));
});
