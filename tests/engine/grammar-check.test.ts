import { describe, expect, it } from "vitest";
import { applyCorrections, articleFor, checkGrammar } from "@/engine/grammar-check";

const fix = (s: string) => applyCorrections(s, checkGrammar(s));

describe("articleFor", () => {
  it.each([["hour", "an"], ["user", "a"], ["university", "a"], ["honest", "an"], ["API", "an"], ["SEO", "an"], ["URL", "a"], ["CRM", "a"], ["NDIS", "an"], ["AI", "an"], ["SaaS", "a"], ["MVP", "an"], ["CEO", "a"], ["FAQ", "an"], ["one-page", "a"], ["8-week", "an"], ["18-month", "an"], ["11-page", "an"], ["100-page", "a"], ["uninteresting", "an"], ["unique", "a"], ["useful", "a"], ["idea", "an"], ["European", "a"]])("%s → %s", (w, a) => expect(articleFor(w)).toBe(a));
});

describe("checkGrammar corrects", () => {
  it.each([
    ["Let's discuss about the price.", "Let's discuss the price."],
    ["Myself Sam and I build websites.", "I'm Sam and I build websites."],
    ["I will revert back tomorrow.", "I will reply tomorrow."],
    ["We have worked with them since two years.", "We have worked with them for two years."],
    ["He don't like it.", "He doesn't like it."],
    ["It save you time.", "It saves you time."],
    ["One of my client asked me.", "One of my clients asked me."],
    ["Thanks for the feedbacks.", "Thanks for the feedback."],
    ["I'm developer.", "I'm a developer."],
    ["We built chatbot for a clinic.", "We built a chatbot for a clinic."],
    ["We built AI agent for a gym.", "We built an AI agent for a gym."],
    ["I sent an useful report.", "I sent a useful report."],
    ["It is a honest answer.", "It is an honest answer."],
    ["I am looking forward to meet you.", "I am looking forward to meeting you."],
    ["We did not went live.", "We did not go live."],
    ["This one is more better.", "This one is better."],
    ["Because the site was slow, so we rebuilt it.", "Because the site was slow, we rebuilt it."],
    ["Although it was late, but we finished.", "Although it was late, we finished."],
    ["I am agree with you.", "I agree with you."],
    ["Every clients want this.", "Every client wants this."],
    ["we launched every months.", "we launched every month."],
    ["We get less clicks now.", "We get fewer clicks now."],
    ["See you in Monday.", "See you on Monday."],
    ["Did you received my email?", "Did you receive my email?"],
    ["The client doesn't wants to pay.", "The client doesn't want to pay."],
    ["I have sent the invoice yesterday.", "I sent the invoice yesterday."],
    ["If it will rain, we will film inside.", "If it rains, we will film inside."],
    ["How long are you waiting?", "How long have you been waiting?"],
    ["Can you tell me what is the price?", "Can you tell me what the price is?"],
    ["We post on the Instagram.", "We post on Instagram."],
    ["You will send it, isn't it?", "You will send it, right?"],
    ["We built a five pages website.", "We built a five-page website."],
    ["It is not enough big.", "It is not big enough."],
    ["He said me the price.", "He told me the price."],
    ["Can you explain me the plan?", "Can you explain the plan?"],
  ])("%s", (wrong, right) => expect(fix(wrong)).toBe(right));
});

describe("checkGrammar stays quiet on correct English", () => {
  it.each([
    "We built the chatbot in two weeks and it saves them six hours a week.",
    "How much does it cost to run?",
    "Let it run for a week, then check the report.",
    "I'm the founder of Brightdesk, and I'm a developer.",
    "We talked about the price and discussed the plan.",
    "She has been a client for two years, since 2023.",
    "I am having a meeting with the team at three.",
    "We need website copy before Friday.",
    "We launched on March 14 and grew in April.",
    "It's an AI agent, not a chatbot.",
    "An hour later, a user called us.",
    "Could it make a mistake? Yes, and it can help you fix it.",
    "I want to call you because I have an idea.",
    "We have system updates every Tuesday.",
    "The clients want results, not reports.",
    "What we should do is ask one question.",
    "Our agents answer every enquiry in under a minute.",
    "He didn't want the bigger plan.",
    "That is as much as we can do, so let's stop there.",
    "Plan A costs less money.",
    "She has worked here since last year, and we have built six sites in the last month.",
    "Do you know how long it takes?",
    "Did the team that built it like the result?",
    "I don't have made-up numbers, only real ones.",
    "What we did was simple, and it did help.",
    "Tell me when you will arrive.",
    "If you need help, we will call you.",
    "Do the clients who paid want the report?",
  ])("%s", (ok) => expect(checkGrammar(ok).map((c) => `${c.wrong} → ${c.right}`)).toEqual([]));
});
