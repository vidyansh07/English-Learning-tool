/** What the Pitch Spinner can land on: topics with the points a listener waits for, and twists we can check. */
import type { JargonEntry, KeyPoint } from "@/content/schema";
import { mentions, tokens } from "@/engine/text";
import { findJargon, hasComparison, sentenceStats } from "./tools";

export interface PitchTopic { id: string; name: string; task: string; points: KeyPoint[] }
const point = (label: string, ...cues: string[]): KeyPoint => ({ label, cues });

const PROBLEM = point("Their problem today", "right now", "at the moment", "problem", "miss", "lose", "by hand", "too long", "struggle", "every week", "waste", "hard to", "busy");
const CHANGE = point("What changes for them", "so you", "so your", "so that", "which means", "that means", "you'll", "more time", "fewer", "save", "less work", "instead of");
const NEXT = point("A clear next step", "next step", "this week", "next week", "on monday", "book", "call me", "would you like", "shall we", "send you", "start with", "want me to");
const PRICE = point("The price, said plainly", "it costs", "the price", "dollars", "a month", "per month", "one-off", "you pay", "the cost");

export const PITCH_TOPICS: PitchTopic[] = [
  { id: "agent", name: "An AI agent for enquiries", task: "Pitch an AI agent that answers their enquiries.", points: [PROBLEM, point("What the agent does", "answers", "replies", "books", "checks", "sends", "asks", "agent"), point("What stays with people", "your team", "a person", "people", "you decide", "you still", "staff", "you approve", "hand over"), NEXT] },
  { id: "website", name: "A new website", task: "Pitch a new website for this client.", points: [PROBLEM, point("What the new site does better", "faster", "easy to", "easier", "find", "on a phone", "book online", "clear", "one page", "load"), CHANGE, NEXT] },
  { id: "marketing", name: "A monthly marketing plan", task: "Pitch a monthly marketing plan.", points: [PROBLEM, point("What happens each month", "each month", "every month", "every week", "posts", "ads", "report", "content", "campaign"), point("How you measure it", "measure", "enquiries", "leads", "number", "compare", "track", "results", "count"), NEXT] },
  { id: "project", name: "Your best project", task: "Show them your best project, as if it could be theirs.", points: [point("Who it was for", "a client", "for a", "they were", "they had", "owner", "a team", "a clinic", "a company"), point("What it does", "it answers", "it sends", "it checks", "it shows", "it helps", "it can", "we built", "i built"), point("A result", "percent", "result", "fewer", "hours", "after", "since", "doubled", "half", "extra"), NEXT] },
  { id: "price", name: "Your price", task: "Say your price, and make it feel fair.", points: [point("What they get", "you get", "includes", "covers", "included", "for that", "that pays for"), PRICE, point("Why it is worth it", "because", "instead of", "compared with", "save", "worth", "less than", "pays for itself", "earn"), NEXT] },
  { id: "pilot", name: "A small paid trial", task: "Offer a small paid trial, not the whole project.", points: [point("The small first step", "small", "pilot", "trial", "two weeks", "four weeks", "one part", "start with", "test", "first"), PRICE, point("What you both learn", "see if", "learn", "find out", "at the end", "then decide", "you can decide", "we'll know"), NEXT] },
  { id: "team", name: "AI and their team", task: "Explain how AI will change their team's day, and how it won't.", points: [point("What AI takes over", "it answers", "it writes", "it sorts", "repeat", "boring", "takes over", "handles", "does the", "copy"), point("What stays with people", "your team", "people", "a person", "you decide", "still", "staff", "you approve", "human"), point("How the team gets ready", "train", "show", "support", "questions", "practise", "explain", "learn", "session")] },
  { id: "reels", name: "Why their reels get no views", task: "Tell them why their reels get no views, and what to try.", points: [point("What goes wrong", "first line", "first second", "first three seconds", "hook", "too long", "nobody", "boring", "scroll", "stop watching"), point("What to try", "instead", "try", "start with", "change", "show", "tell", "ask", "cut"), point("One example", "for example", "imagine", "such as", "say you", "like this", "picture"), NEXT] },
  { id: "paperwork", name: "Less paperwork", task: "Pitch a tool that shrinks their paperwork.", points: [PROBLEM, point("What the tool does", "fills", "form", "sends", "checks", "reminds", "once", "automatic", "tool", "stores"), point("How it stays safe", "safe", "private", "secure", "only you", "access", "approve", "review", "check"), CHANGE] },
  { id: "vision", name: "Your three-year vision", task: "Share where you are going in the next three years.", points: [point("Where you are going", "we want", "in three years", "i want", "our goal", "vision", "we will", "we are building"), point("Why now", "now", "today", "this year", "changed", "until now", "the right time", "for the first time"), point("Why it matters to them", "for you", "you will", "your business", "businesses like yours", "so you", "your team")] },
  { id: "proof", name: "A result for someone like them", task: "Tell them about a result you got for someone like them.", points: [point("Before", "before", "used to", "when we started", "at first", "in the past", "they were", "they had"), point("What you did", "we built", "we changed", "we moved", "we wrote", "i built", "we added", "we set up", "we made"), point("The result, with a number", "percent", "fewer", "hours", "dollars", "half", "twice", "doubled", "extra", "a week"), point("The link to them", "your team", "your business", "for you", "same way", "similar", "do the same", "like you")] },
  { id: "renewal", name: "One more year together", task: "Ask them to stay with you for another year.", points: [point("What went well", "went well", "worked", "this year", "we grew", "we reached", "better", "you got"), point("What was hard", "hard", "difficult", "slow", "didn't", "late", "mistake", "could be better"), point("The plan for next year", "next year", "plan", "i'd like", "focus", "we'll", "add"), NEXT] },
];

export interface Twist { id: string; name: string; tip: string; check: (text: string, jargon: JargonEntry[]) => boolean }
const cue = (...cues: string[]) => (text: string) => { const t = tokens(text); return cues.some((c) => mentions(t, c)); };
const opening = (n: number, ...cues: string[]) => (text: string) => { const t = tokens(text).slice(0, n); return cues.some((c) => mentions(t, c)); };
const NUMBER = /^(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\w+teen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|percent|half|twice)$/;
const hasNumber = (text: string) => tokens(text).some((t) => NUMBER.test(t));

export const TWISTS: Twist[] = [
  { id: "short", name: "They are walking to their car", tip: "Stay under 80 words.", check: (t) => tokens(t).length <= 80 },
  { id: "jargon", name: "They hate jargon", tip: "Not one tech word.", check: (t, j) => findJargon(t, j).length === 0 },
  { id: "question", name: "End with a question", tip: "Ask it, then stop talking.", check: (t) => /\?\s*$/.test(t) || ["would you", "can you", "do you", "shall we", "could we", "can we", "can i", "could i", "are you", "does that", "is that", "would it", "should we", "what do", "what would", "when would", "how does", "how about", "which one"].some((q) => mentions(tokens(t).slice(-16), q)) },
  { id: "burned", name: "The last supplier let them down", tip: "Say how they will always know what is happening.", check: cue("every week", "every friday", "update", "in writing", "call you", "see the work", "show you", "you will see", "tell you", "if something goes wrong") },
  { id: "number", name: "Use one real number", tip: "One is enough. Say it slowly.", check: hasNumber },
  { id: "trust", name: "They do not trust AI", tip: "Agree with the worry first, then show who stays in control.", check: cue("understand", "fair", "you approve", "you can check", "a person", "you decide", "start small", "small test", "your team", "you stay in control", "stay in control") },
  { id: "compare", name: "Compare it with daily life", tip: "\"It's a bit like…\" is all you need.", check: hasComparison },
  { id: "again", name: "They said no last year", tip: "Say what is different now.", check: cue("last year", "last time", "since then", "changed", "different", "this time", "now we", "now it") },
  { id: "partner", name: "Their business partner is listening too", tip: "Speak to both people.", check: cue("both", "each of you", "together", "the two of you") },
  { id: "tired", name: "No \"good\", \"very\" or \"really\"", tip: "Reach for a more exact word.", check: (t) => !tokens(t).some((w) => ["good", "very", "really"].includes(w)) },
  { id: "story", name: "Start with a tiny story", tip: "\"Last week, a client…\" works every time.", check: opening(16, "last week", "last month", "last year", "yesterday", "one day", "when", "ago", "there was", "met", "called me", "a client", "this morning") },
  { id: "plain", name: "English is their second language", tip: "Short sentences. One idea in each.", check: (t) => sentenceStats(t).perSentence <= 14 },
  { id: "price", name: "They ask the price first", tip: "Say an amount in dollars, then keep going.", check: (t) => hasNumber(t) && cue("dollars", "a month", "it costs", "the price", "per month")(t) },
  { id: "thanks", name: "Thank them for something first", tip: "Be specific. What did they do?", check: opening(20, "thank", "thanks", "appreciate", "grateful") },
];
