/** Things worth talking about for a minute: the learner's own work, money, clients and plans. */
import type { Domain, Skill, Stage } from "@/content/schema";
import { fillSlots, type StoryProfile } from "@/content/slots";
import { shuffle, type Rng } from "@/engine/random";

export interface Topic {
  id: string;
  /** The task, as said to the learner. May use {slots} from My Story. */
  text: string;
  /** A first line for when the mind goes blank. May use {slots}. */
  start: string;
  stage: Stage;
  skill: Skill;
  domain: Domain;
}
type Row = [text: string, start: string, skill: Skill, domain: Domain];

const ROWS: Record<Stage, Row[]> = {
  intro: [
    ["Introduce yourself to a clinic owner you have just met at a networking night.", "Hi, I'm {name}. I help…", "structure", "general"],
    ["Explain your job to your grandmother. She has never used a chatbot.", "You know when you call a shop and nobody answers?", "simplify", "ai"],
    ["Say what {business} does. Your listener is holding a coffee and looking at the door.", "{business} helps…", "structure", "general"],
    ["Tell a new client why you started this work.", "I started this because…", "fluency", "general"],
    ["Introduce one person you work with. What do they do better than anyone else?", "I'd like you to meet…", "words", "general"],
    ["You join a video call and everyone is silent. Warm up the room.", "While we wait for the others, …", "fluency", "general"],
  ],
  discovery: [
    ["Describe the questions you ask before you build anything for a client.", "Before I build anything, I ask…", "structure", "web"],
    ["A client says, \"I need AI.\" Explain what you want to know first.", "First, I'd like to know…", "simplify", "ai"],
    ["Tell the story of a client who asked for one thing but needed another.", "They came to us for…", "grammar", "general"],
    ["Describe how a busy clinic handles phone calls on a Monday morning.", "The phone starts at eight, and…", "words", "ai"],
    ["Walk through how a care provider plans the roster for one week.", "On Thursday, the coordinator opens…", "simplify", "care"],
    ["Explain why you listen more than you talk on a first call.", "On a first call, I try to…", "fluency", "general"],
  ],
  explain: [
    ["Explain what an AI agent does. Use one job from a plumber's day.", "Imagine a plumber under a sink when the phone rings.", "simplify", "ai"],
    ["Explain {project} to a person who hates technology.", "Picture the busiest hour of your day.", "simplify", "ai"],
    ["Explain how a website turns a visitor into a customer.", "Somebody lands on your page with a question.", "structure", "web"],
    ["Explain automation with something people do in a kitchen.", "It's a bit like a rice cooker.", "simplify", "ai"],
    ["Tell a client what happens between \"yes\" and launch day.", "In the first week, we…", "structure", "web"],
    ["Explain why a chatbot sometimes gives a wrong answer, and what you do about it.", "It can be wrong, so we…", "simplify", "ai"],
  ],
  features: [
    ["Describe what you built this week, and who it helps.", "This week, I built…", "grammar", "web"],
    ["Pick one feature you are proud of. What does it do, and why does the client care?", "The part clients like most is…", "structure", "web"],
    ["Describe a feature you removed, and why the product got better.", "We used to have…", "grammar", "web"],
    ["Explain how you keep client data safe, without scaring anyone.", "Only three people can see…", "simplify", "web"],
    ["Name the tools you work with, and say what each one does in plain words.", "We used {stack}.", "simplify", "ai"],
    ["Explain why a feature that looks simple took three weeks.", "On the screen, it's one button. Behind it, …", "structure", "web"],
  ],
  money: [
    ["Say your price, and explain what the client gets for it.", "It costs {price}, and that covers…", "money", "general"],
    ["Explain how your business makes money, as if to a new accountant.", "We earn money in two ways.", "money", "general"],
    ["Explain the difference between revenue and profit. Use a café as the example.", "Say a café sells $1,000 of coffee a day.", "money", "general"],
    ["A client asks, \"Will this pay for itself?\" Answer without promising anything.", "Let's use your own numbers.", "money", "ai"],
    ["Explain why you charge every month, not only once.", "The work doesn't stop on launch day.", "money", "marketing"],
    ["Talk about a cost you cut in your business, and what happened next.", "We were paying for…", "words", "general"],
  ],
  proof: [
    ["Tell the story of your best result. Include one real number.", "Before we started, …", "structure", "marketing"],
    ["Describe a test that failed, and what it taught you.", "We expected more clicks, but…", "grammar", "marketing"],
    ["Describe a client before and after they worked with you.", "Six months ago, …", "words", "general"],
    ["Explain a result that looks small but matters a lot.", "It was only…, but…", "words", "general"],
    ["What is the kindest thing a client has said about your work? Tell the story behind it.", "She sent me a message that said…", "fluency", "general"],
    ["Explain how you check that your work is working.", "Every Monday, I look at…", "structure", "marketing"],
  ],
  objection: [
    ["Answer a client who says, \"It's too expensive.\"", "I understand. Can I ask what you're comparing it with?", "money", "general"],
    ["Talk about a difficult client, and how you stayed calm.", "He called me three times that day.", "fluency", "general"],
    ["A support worker is afraid that AI will take her job. Answer her honestly.", "That's a fair worry.", "simplify", "care"],
    ["Someone comments, \"AI content is lazy.\" Reply on video.", "You're half right.", "words", "marketing"],
    ["The client's last developer disappeared. Explain how you work, without insulting anyone.", "I'm sorry that happened. Here's how we work.", "structure", "web"],
    ["A client wants it by Friday, and you need two weeks. Explain why.", "I can give you one part by Friday.", "structure", "web"],
  ],
  conclusion: [
    ["Finish a long meeting. Give three points, then stop.", "Let me pull this together.", "structure", "general"],
    ["Sum up your last client call. The client's boss has just walked in.", "In short, …", "structure", "general"],
    ["End a project demo, and say what happens next.", "That's everything on the screen.", "structure", "web"],
    ["Recap a month of marketing: what went up, what went down, and what you will change.", "Enquiries went up this month.", "money", "marketing"],
    ["Explain a decision you made this week. Finish with the reason, in one sentence.", "This week, I decided to…", "grammar", "general"],
    ["Close a workshop with the one thing people should remember tomorrow.", "If you forget everything else, …", "fluency", "general"],
  ],
  closing: [
    ["Ask a client to go ahead. Be kind, and be direct.", "Based on what you've told me, …", "structure", "general"],
    ["Offer two options, and say which one you would choose in their place.", "There are two good ways to do this.", "structure", "web"],
    ["Suggest a small first project to a nervous client.", "We don't have to start big.", "words", "ai"],
    ["Explain the next three steps after a client signs.", "Once you sign, …", "structure", "general"],
    ["Say no to a project that is wrong for you, and stay on good terms.", "Thank you for thinking of us.", "words", "general"],
    ["Talk about the last deal you won. What made them say yes?", "At first, they weren't sure.", "grammar", "general"],
  ],
  followup: [
    ["Leave a voicemail for {client}, who has had your proposal for five days.", "Hi {client}, it's {name}.", "structure", "general"],
    ["Explain a delay to a client before they ask about it.", "I'd rather tell you this early.", "structure", "web"],
    ["Check in with a client one month after launch.", "It's been a month, so…", "fluency", "general"],
    ["Ask a happy client to introduce you to one person.", "I'm glad it's working. Can I ask a small favour?", "words", "general"],
    ["Update a care provider on their new roster tool after the first week.", "In the first week, your team…", "grammar", "care"],
    ["Apologise for a mistake in a report, and explain the fix.", "I found a mistake in the report I sent you on Monday.", "grammar", "marketing"],
  ],
  vision: [
    ["Describe a normal Tuesday for your clients, five years from now.", "It's Tuesday, and nobody is…", "words", "ai"],
    ["Explain your vision to an investor who backs only two companies a year.", "We want to {vision}.", "structure", "general"],
    ["Say why now is the right time for small businesses to use AI agents.", "Two years ago, this was…", "structure", "ai"],
    ["Describe the company you want to run, not only the product you want to sell.", "I want a company where…", "words", "general"],
    ["Explain what you will never automate, and why.", "Some jobs should stay with people.", "words", "ai"],
    ["Talk about one thing you want to learn this year. How will it help your clients?", "This year, I want to learn…", "fluency", "general"],
  ],
  hook: [
    ["Record a reel about a mistake you made with your first client.", "I nearly lost my first client.", "structure", "marketing"],
    ["Open a video for tradies who miss phone calls.", "When you're on a roof, who answers your phone?", "words", "marketing"],
    ["Show Instagram what your work looks like on a messy day.", "Nobody posts this part.", "fluency", "marketing"],
    ["Talk about a popular marketing tip you disagree with.", "Everyone says you should post every day.", "words", "marketing"],
    ["Teach one useful thing about Instagram captions.", "Your first line has one job.", "simplify", "marketing"],
    ["Tell the story behind your latest project, like a film trailer.", "It began with one missed call.", "grammar", "web"],
  ],
};

export const TOPICS: Topic[] = Object.entries(ROWS).flatMap(([stage, rows]) =>
  rows.map(([text, start, skill, domain], i) => ({ id: `${stage}-${i + 1}`, text, start, skill, domain, stage: stage as Stage })));

export interface TopicWish { stage?: string; skill?: string; /** Topics used lately, by id or by the text the learner saw. */ avoid?: readonly string[]; profile?: StoryProfile }
/** A topic that fits the wish and was not used lately. Never returns nothing. */
export function pickTopic(wish: TopicWish = {}, rng: Rng = Math.random): Topic {
  const fits = TOPICS.filter((t) => (!wish.stage || t.stage === wish.stage) && (!wish.skill || t.skill === wish.skill));
  const pool = fits.length ? fits : TOPICS;
  const fresh = pool.filter((t) => !wish.avoid?.includes(t.id) && !wish.avoid?.includes(fillSlots(t.text, wish.profile)));
  return shuffle(fresh.length ? fresh : pool, rng)[0]!;
}

export const STAGE_NAMES: Record<Stage, string> = { intro: "Introductions", discovery: "Asking", explain: "Explaining", features: "Features", money: "Money", proof: "Results", objection: "Doubts", conclusion: "Wrapping up", closing: "Closing", followup: "Follow-up", vision: "Vision", hook: "Reels and video" };
