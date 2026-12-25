/** The path: twelve units from "hello" to "here is my vision". Lessons are recipes over the content packs. */
import type { Stage } from "@/content/schema";
import type { CoachId } from "./coaches";
import type { Filter } from "./session";

export type LessonKind = "learn" | "drill" | "listen" | "talk" | "story" | "lock" | "boss";
export interface Lesson { id: string; kind: LessonKind; title: string; line: string; filter?: Filter; count?: number; stage?: Stage; /** Speaking lessons: blueprint ids that fit the title, easiest first. */ tasks?: string[] }
export interface Unit { id: string; n: number; title: string; goal: string; coach: CoachId; colour: "lagoon" | "wattle" | "gum" | "bottlebrush" | "jacaranda" | "reef"; stage: Stage; lessons: Lesson[] }

type Draft = Omit<Unit, "n" | "lessons"> & { lessons: Omit<Lesson, "id">[] };
const talk = (stage: Stage, title: string, line: string, tasks: string[]): Omit<Lesson, "id"> => ({ kind: "talk", title, line, stage, tasks: tasks.map((t) => `b-${t}`) });
const lock = (stage: Stage, line: string): Omit<Lesson, "id"> => ({ kind: "lock", title: "Lock it in", line, stage });
const boss = (title: string, line: string, filter: Filter): Omit<Lesson, "id"> => ({ kind: "boss", title, line, filter, count: 12 });

const DRAFTS: Draft[] = [
  { id: "hello", title: "Introduce yourself", goal: "Say who you are and why it matters in 30 seconds.", coach: "kooka", colour: "lagoon", stage: "intro", lessons: [
    { kind: "learn", title: "First lines", line: "Openings that sound natural in Australia", filter: { stages: ["intro"], kinds: ["choice", "order"] }, count: 8 },
    { kind: "drill", title: "I'm a, I'm the", line: "Jobs and roles with the right article", filter: { tags: ["g-articles-jobs-and-roles"] }, count: 8 },
    { kind: "listen", title: "Hear and copy", line: "Repeat six openings aloud", filter: { stages: ["intro"], kinds: ["say", "dictation"] }, count: 6 },
    { kind: "drill", title: "Stop saying \"good\"", line: "Six better words for people and work", filter: { tags: ["tired:good", "tired:nice"] }, count: 10 },
    talk("intro", "Your 30 seconds", "Say your own introduction and get a scorecard", ["intro-ten-seconds", "intro-thirty-seconds", "intro-networking", "intro-sixty-seconds"]),
    { kind: "story", title: "Story time", line: "A short story about a first meeting", stage: "intro" },
    lock("intro", "Learn your introduction by heart"),
    boss("Boss: the busy stranger", "They have one minute. Make it count.", { stages: ["intro"] }) ] },
  { id: "small-words", title: "Small words, big trust", goal: "Use a, an, the and nothing without stopping to think.", coach: "quill", colour: "gum", stage: "intro", lessons: [
    { kind: "learn", title: "Listen to the first sound", line: "a user, an hour, an SEO report", filter: { tags: ["g-articles-a-or-an-sound", "g-articles-abbreviations", "g-articles-adjective-changes-sound"] }, count: 10 },
    { kind: "drill", title: "First time, second time", line: "a website, then the website", filter: { tags: ["g-articles-first-then-second", "g-articles-we-both-know"] }, count: 10 },
    { kind: "drill", title: "Words you cannot count", line: "feedback, software, advice, traffic", filter: { tags: ["g-noun-uncountable", "g-articles-no-a-with-uncountables"] }, count: 10 },
    { kind: "drill", title: "Heal an email", line: "Two short passages", filter: { kinds: ["passage"] }, count: 2 },
    { kind: "listen", title: "Hear the small words", line: "They are quiet, but they are there", filter: { kinds: ["dictation"] }, count: 5 },
    { kind: "drill", title: "Build it right", line: "Put articles in their place", filter: { tags: ["g-articles-the-best-first-same", "g-articles-the-noun-of", "g-articles-phrases-with-a-or-the", "g-articles-phrases-with-no-article"] }, count: 8 },
    { kind: "drill", title: "Heal a pitch", line: "Longer and harder", filter: { kinds: ["passage"] }, count: 2 },
    boss("Boss: the careful reader", "This client notices every missing word.", { skills: ["articles"] }) ] },
  { id: "listen-first", title: "Ask and listen", goal: "Find the real problem before you offer anything.", coach: "kooka", colour: "wattle", stage: "discovery", lessons: [
    { kind: "learn", title: "Questions that open people", line: "What, how and tell me about", filter: { stages: ["discovery"], kinds: ["choice", "order"] }, count: 8 },
    { kind: "drill", title: "Question grammar", line: "Do, does, did and polite questions", filter: { tags: ["g-question-do-does-did", "g-question-polite", "g-order-indirect-questions"] }, count: 10 },
    { kind: "listen", title: "Ask it aloud", line: "Let your voice rise in the right place", filter: { stages: ["discovery"], kinds: ["say"] }, count: 6 },
    { kind: "drill", title: "Aussie small talk", line: "Understand what they really mean", filter: { tags: ["aussie"] }, count: 8 },
    talk("discovery", "Run a discovery", "Ask, repeat back and check", ["discovery-goals", "discovery-pain", "discovery-repeat-back", "discovery-success"]),
    { kind: "story", title: "Story time", line: "What one good question changed", stage: "discovery" },
    lock("discovery", "Make your best questions automatic"),
    boss("Boss: the silent client", "Short answers only. Keep it moving.", { stages: ["discovery"] }) ] },
  { id: "explain", title: "Explain your project", goal: "Problem, what you built, result: in that order.", coach: "kooka", colour: "bottlebrush", stage: "explain", lessons: [
    { kind: "learn", title: "The order of a clear story", line: "Problem, solution, result", filter: { stages: ["explain", "proof"], kinds: ["ladder", "choice"] }, count: 8 },
    { kind: "drill", title: "What you did, what you have done", line: "Past simple and present perfect", filter: { tags: ["g-tense-perfect-vs-past", "g-tense-how-long", "g-tense-did-plain-verb"] }, count: 10 },
    { kind: "listen", title: "Hear and copy", line: "Project lines worth stealing", filter: { stages: ["explain", "proof"], kinds: ["say", "dictation"] }, count: 6 },
    { kind: "drill", title: "Linking words", line: "So, because, which means", filter: { tags: ["g-connect-which-means", "g-connect-one-link"] }, count: 10 },
    talk("explain", "Explain it in a minute", "Use your own best project", ["explain-three-sentences", "explain-problem-solution-result", "explain-before-after-bridge", "explain-so-what"]),
    { kind: "story", title: "Story time", line: "A project that went sideways", stage: "explain" },
    lock("explain", "Know your project story by heart"),
    boss("Boss: \"So what?\"", "They want the result, not the process.", { stages: ["explain", "proof"] }) ] },
  { id: "features", title: "Features and how you built them", goal: "Turn each feature into a benefit the client can feel.", coach: "wombat", colour: "jacaranda", stage: "features", lessons: [
    { kind: "learn", title: "Feature, benefit, proof", line: "Three steps for every feature", filter: { stages: ["features"], kinds: ["ladder", "choice"] }, count: 8 },
    { kind: "drill", title: "Website and app words", line: "In plain English", filter: { tags: ["jargon:web", "jargon:data"] }, count: 10 },
    { kind: "listen", title: "Hear and copy", line: "Calm answers about technology", filter: { stages: ["features"], kinds: ["say", "dictation"] }, count: 6 },
    { kind: "drill", title: "Better verbs", line: "More exact than make, do and get", filter: { tags: ["tired:make", "tired:do", "tired:get", "tired:use", "tired:build", "tired:fix"] }, count: 10 },
    talk("features", "How I built it", "Explain it with no jargon", ["features-stack-one-line", "features-how-built", "features-benefit-proof"]),
    { kind: "story", title: "Story time", line: "The feature nobody asked for", stage: "features" },
    lock("features", "One feature, one perfect explanation"),
    boss("Boss: the curious engineer", "Technical, but fair.", { stages: ["features"] }) ] },
  { id: "simple-tech", title: "AI in plain words", goal: "Explain agents and automation so anyone can repeat it.", coach: "wombat", colour: "reef", stage: "explain", lessons: [
    { kind: "learn", title: "AI words, simple meanings", line: "Agent, prompt, workflow and friends", filter: { tags: ["jargon:ai"], kinds: ["choice"] }, count: 10 },
    { kind: "drill", title: "Pick the human answer", line: "What would a client understand?", filter: { facets: [":line"] }, count: 8 },
    { kind: "listen", title: "Say it simply", line: "Read client-ready explanations", filter: { tags: ["jargon:ai", "jargon:web"], kinds: ["say"] }, count: 5 },
    { kind: "drill", title: "Marketing words", line: "Leads, funnels and conversion", filter: { tags: ["jargon:marketing"] }, count: 10 },
    talk("explain", "Explain an AI agent", "To someone who has never used one", ["explain-ai-agent", "explain-chatbot", "explain-analogy"]),
    { kind: "drill", title: "Care words", line: "Speak well with NDIS providers", filter: { tags: ["jargon:care"] }, count: 8 },
    { kind: "drill", title: "Mixed review", line: "All the terms together", filter: { skills: ["simplify"] }, count: 12 },
    boss("Boss: the confused owner", "One jargon word and you lose them.", { skills: ["simplify"] }) ] },
  { id: "better-words", title: "Words with colour", goal: "Swap tired adjectives for exact ones.", coach: "platy", colour: "lagoon", stage: "proof", lessons: [
    { kind: "learn", title: "Goodbye, very", line: "One strong word instead of two weak ones", filter: { tags: ["tired:very"] }, count: 10 },
    { kind: "drill", title: "Weak to strong", line: "Climb the ladder", filter: { facets: [":ladder"] }, count: 6 },
    { kind: "drill", title: "Opposites", line: "The fastest way to fix a meaning", filter: { facets: [":ant"] }, count: 10 },
    { kind: "drill", title: "Easily confused", line: "Affect or effect, hire or rent", filter: { tags: ["confusing-pairs"] }, count: 10 },
    talk("proof", "Describe your best work", "Without good, nice or amazing", ["proof-case-study", "proof-testimonial-story", "proof-numbers-context"]),
    { kind: "drill", title: "From memory", line: "No choices this time", filter: { kinds: ["type"], skills: ["words"] }, count: 8 },
    { kind: "listen", title: "Give words their weight", line: "Stress the word that matters", filter: { kinds: ["say", "stress"], skills: ["fluency", "accent"] }, count: 8 },
    boss("Boss: the bored editor", "They have heard \"amazing\" ten times today.", { skills: ["words"] }) ] },
  { id: "money", title: "Money talk", goal: "Say prices, revenue and profit without shrinking.", coach: "wombat", colour: "wattle", stage: "money", lessons: [
    { kind: "learn", title: "Revenue, profit, margin", line: "What each one really means", filter: { tags: ["jargon:finance"] }, count: 10 },
    { kind: "drill", title: "Big numbers", line: "Lakh and crore to million", filter: { tags: ["num"] }, count: 10 },
    { kind: "listen", title: "Say the price", line: "Clear, calm, then stop talking", filter: { stages: ["money"], kinds: ["say", "dictation"] }, count: 6 },
    { kind: "drill", title: "Price lines", line: "Strong and weak ways to say it", filter: { stages: ["money"], kinds: ["choice", "ladder"] }, count: 8 },
    talk("money", "How you make money", "Explain your revenue in 45 seconds", ["money-how-we-earn", "money-revenue-vs-profit", "money-margin-one-dollar"]),
    { kind: "story", title: "Story time", line: "The cheapest quote", stage: "money" },
    lock("money", "Your price line, word for word"),
    boss("Boss: the price hunter", "\"Can you do it cheaper?\"", { skills: ["money"] }) ] },
  { id: "doubt", title: "Handle doubt", goal: "Stay calm, agree with the worry, answer it.", coach: "roo", colour: "bottlebrush", stage: "objection", lessons: [
    { kind: "learn", title: "Listen, agree, answer", line: "The calm pattern", filter: { stages: ["objection"], kinds: ["ladder", "choice"] }, count: 8 },
    { kind: "drill", title: "If and will", line: "Conditions and promises you can keep", filter: { tags: ["g-connect-if-offers", "g-tense-future-forms"] }, count: 10 },
    { kind: "listen", title: "Hear and copy", line: "Warm voice, firm words", filter: { stages: ["objection"], kinds: ["say", "dictation"] }, count: 6 },
    { kind: "drill", title: "Phrases that travel", line: "Indian English to Australian English", filter: { tags: ["g-indian-english"] }, count: 10 },
    talk("objection", "\"It is too expensive\"", "Answer without a discount", ["objection-too-expensive", "objection-cheaper-please"]),
    { kind: "story", title: "Story time", line: "A no that became a yes", stage: "objection" },
    lock("objection", "One calm answer you can always use"),
    boss("Boss: the sceptic", "Burned before. Trusts nobody.", { stages: ["objection"] }) ] },
  { id: "social", title: "Hooks and captions", goal: "Say one useful thing before they scroll away.", coach: "roo", colour: "jacaranda", stage: "hook", lessons: [
    { kind: "learn", title: "Hooks that work", line: "Two versions, one winner", filter: { stages: ["hook"], kinds: ["choice"] }, count: 10 },
    { kind: "drill", title: "Words everyone is tired of", line: "And what to write instead", filter: { tags: ["trend"] }, count: 10 },
    { kind: "listen", title: "Talk to the camera", line: "Energy up, speed down", filter: { stages: ["hook"], kinds: ["say"] }, count: 6 },
    { kind: "drill", title: "Post order", line: "Hook, value, action", filter: { stages: ["hook"], kinds: ["ladder", "order", "choice"] }, count: 6 },
    talk("hook", "Record a 30-second reel", "Hook, one idea, one action", ["hook-reel-contrast", "hook-story-poll", "hook-camera-confession"]),
    { kind: "story", title: "Story time", line: "The post that nobody liked", stage: "hook" },
    lock("hook", "A reel script you can say without reading"),
    boss("Boss: the fast thumb", "You have three seconds.", { stages: ["hook"] }) ] },
  { id: "close", title: "Wrap up and close", goal: "Sum up, ask, then be quiet.", coach: "kooka", colour: "gum", stage: "closing", lessons: [
    { kind: "learn", title: "Three-point summary", line: "End so they remember", filter: { stages: ["conclusion"], kinds: ["ladder", "choice"] }, count: 8 },
    { kind: "drill", title: "Ask for the next step", line: "Clear, with a date", filter: { stages: ["closing"], kinds: ["ladder", "choice", "order"] }, count: 8 },
    { kind: "listen", title: "Hear and copy", line: "Closing lines, falling voice", filter: { stages: ["closing", "conclusion"], kinds: ["say", "dictation"] }, count: 6 },
    { kind: "drill", title: "Follow up", line: "Messages that get answers", filter: { stages: ["followup"] }, count: 8 },
    talk("closing", "Close the call", "Sum up and ask for a decision", ["closing-next-step-date", "closing-direct-ask", "closing-two-options", "closing-small-pilot"]),
    { kind: "story", title: "Story time", line: "The silence after the price", stage: "closing" },
    lock("closing", "Your closing line, ready for any call"),
    boss("Boss: \"Let me think about it\"", "Find out what is really missing.", { stages: ["closing", "conclusion", "followup"] }) ] },
  { id: "vision", title: "Share your vision", goal: "Make an investor or partner see what you see.", coach: "kooka", colour: "reef", stage: "vision", lessons: [
    { kind: "learn", title: "Big idea, plain words", line: "Why now, why you, what next", filter: { stages: ["vision"], kinds: ["ladder", "choice"] }, count: 8 },
    { kind: "drill", title: "Future forms", line: "Will, going to and by next year", filter: { tags: ["g-tense-future-forms", "g-connect-if-offers"] }, count: 10 },
    { kind: "listen", title: "Hear and copy", line: "Slow down for the big line", filter: { stages: ["vision"], kinds: ["say", "dictation"] }, count: 6 },
    { kind: "drill", title: "Investor words", line: "Runway, churn, unit economics", filter: { tags: ["jargon:finance"], kinds: ["choice"] }, count: 10 },
    talk("vision", "Sixty-second pitch", "Problem, answer, proof, ask", ["vision-twenty-seconds", "vision-investor-minute"]),
    { kind: "story", title: "Story time", line: "A pitch in a lift", stage: "vision" },
    lock("vision", "Your vision, word for word"),
    boss("Boss: the investor", "Every skill at once.", {}) ] },
];

export const UNITS: Unit[] = DRAFTS.map((u, i) => ({ ...u, n: i + 1, lessons: u.lessons.map((l, k) => ({ ...l, id: `${u.id}-${k + 1}` })) }));
export const LESSONS = UNITS.flatMap((u) => u.lessons.map((l) => ({ ...l, unit: u })));
export const lessonById = (id: string) => LESSONS.find((l) => l.id === id);

/** Lessons open one after another; the first two units and any started unit are always open. */
export function lessonStatus(done: Record<string, unknown>, id: string): "done" | "open" | "locked" {
  if (id in done) return "done";
  const i = LESSONS.findIndex((l) => l.id === id);
  if (i < 0) return "locked";
  const l = LESSONS[i]!;
  const k = l.unit.lessons.findIndex((x) => x.id === id);
  if (k === 0) return "open";
  return l.unit.lessons[k - 1]!.id in done ? "open" : "locked";
}
export const nextLesson = (done: Record<string, unknown>) => LESSONS.find((l) => !(l.id in done));
