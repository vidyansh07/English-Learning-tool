/** Every game mode. "queue" games run exercises from the content packs; "custom" games have their own screen. */
import type { Skill } from "@/content/schema";
import type { CoachId } from "./coaches";
import type { Filter } from "./session";

export type GameGroup = "quick" | "words" | "grammar" | "speaking" | "listening" | "client";
export interface Game {
  id: string;
  title: string;
  /** What you do, in one short line. */
  blurb: string;
  how: string;
  group: GameGroup;
  skill: Skill;
  coach: CoachId;
  minutes: number;
  mic?: boolean;
  audio?: boolean;
  type: "queue" | "custom";
  filter?: Filter;
  count?: number;
  /** Seconds per question for speed games. */
  clock?: number;
  /** Lives for survival games. */
  lives?: number;
}

export const GROUPS: { id: GameGroup; title: string; line: string }[] = [
  { id: "quick", title: "Quick wins", line: "One to three minutes, anywhere." },
  { id: "words", title: "Word power", line: "Synonyms, opposites and stronger choices." },
  { id: "grammar", title: "Grammar gym", line: "a / an / the, tenses and word order." },
  { id: "speaking", title: "Speak up", line: "Your voice becomes text, then a scorecard." },
  { id: "listening", title: "Ear and accent", line: "Hear it, copy it, own it." },
  { id: "client", title: "Client room", line: "Real talks with practice clients." },
];

export const GAMES: Game[] = [
  { id: "quick-quiz", title: "Quick Quiz", blurb: "Ten mixed questions, one clear answer each.", how: "Pick an answer. Misses come back at the end until you get them.", group: "quick", skill: "words", coach: "kooka", minutes: 3, type: "queue", filter: { kinds: ["choice", "gap"] }, count: 10 },
  { id: "speed-round", title: "Speed Round", blurb: "Eight seconds a question. Trust your first thought.", how: "Answer before the bar runs out. Speed turns knowing into using.", group: "quick", skill: "words", coach: "roo", minutes: 2, type: "queue", filter: { kinds: ["choice", "gap"], skills: ["words", "articles", "grammar", "simplify"] }, count: 15, clock: 8 },
  { id: "survival", title: "Last Life", blurb: "Three lives. How far can you go?", how: "It gets harder as you go. Three misses end the run.", group: "quick", skill: "grammar", coach: "roo", minutes: 4, type: "queue", filter: { kinds: ["choice", "gap", "fix"] }, count: 40, lives: 3 },
  { id: "memory-flip", title: "Memory Flip", blurb: "Find the pairs: word and twin, term and meaning.", how: "Flip two cards. Pairs that match stay open.", group: "quick", skill: "words", coach: "platy", minutes: 3, type: "custom" },
  { id: "swipe-sort", title: "Swipe Sort", blurb: "Left or right? Decide fast.", how: "Swipe or tap each card to its side: a or an, countable or not, safe for clients or not.", group: "quick", skill: "articles", coach: "quill", minutes: 2, type: "custom" },
  { id: "word-burrow", title: "Word Burrow", blurb: "Guess the business word in six tries.", how: "Green is the right letter in the right place. Yellow is the right letter in the wrong place.", group: "quick", skill: "words", coach: "wombat", minutes: 3, type: "custom" },

  { id: "match-up", title: "Match-Up", blurb: "Connect words that mean nearly the same.", how: "Tap a word, then its twin.", group: "words", skill: "words", coach: "platy", minutes: 3, type: "queue", filter: { kinds: ["match"] }, count: 4 },
  { id: "opposites", title: "Opposites", blurb: "Find the word that pulls the other way.", how: "Watch out: one choice is the twin, not the opposite.", group: "words", skill: "words", coach: "platy", minutes: 3, type: "queue", filter: { facets: [":ant"] }, count: 10 },
  { id: "synonym-hunt", title: "Synonym Hunt", blurb: "Catch every word that fits.", how: "Tap all the close words, then check.", group: "words", skill: "words", coach: "platy", minutes: 3, type: "queue", filter: { kinds: ["multi"] }, count: 7 },
  { id: "word-upgrade", title: "Word Upgrade", blurb: "Trade \"very good\" for one strong word.", how: "Pick or type the stronger word.", group: "words", skill: "words", coach: "platy", minutes: 3, type: "queue", filter: { tags: ["tired:very"] }, count: 10 },
  { id: "strength-ladder", title: "Strength Ladder", blurb: "Weak to strong, in the right order.", how: "Tap the words from weakest to strongest.", group: "words", skill: "words", coach: "platy", minutes: 3, type: "queue", filter: { facets: [":ladder"] }, count: 6 },
  { id: "word-rain", title: "Word Rain", blurb: "Catch the twin before it hits the ground.", how: "A target word is on top. Tap falling words that match it. Let the others fall.", group: "words", skill: "words", coach: "roo", minutes: 2, type: "custom" },
  { id: "type-it", title: "From Memory", blurb: "No choices. Just you and the first letter.", how: "Type the missing word. Recalling it is what makes it stick.", group: "words", skill: "words", coach: "platy", minutes: 4, type: "queue", filter: { kinds: ["type"] }, count: 8 },
  { id: "tired-or-fresh", title: "Tired or Fresh", blurb: "Spot the words the whole internet is sick of.", how: "Pick the caption that does not sound copied.", group: "words", skill: "words", coach: "platy", minutes: 3, type: "queue", filter: { tags: ["trend"] }, count: 10 },
  { id: "twins-apart", title: "Twins Apart", blurb: "Revenue or profit? Affect or effect?", how: "Two words that people mix up. Only one fits.", group: "words", skill: "words", coach: "wombat", minutes: 3, type: "queue", filter: { tags: ["confusing-pairs"] }, count: 10 },

  { id: "article-arena", title: "Article Arena", blurb: "a, an, the, or nothing at all.", how: "One gap, four choices. The reason comes right after.", group: "grammar", skill: "articles", coach: "quill", minutes: 3, type: "queue", filter: { skills: ["articles"], kinds: ["gap", "fix"] }, count: 12 },
  { id: "passage-doctor", title: "Passage Doctor", blurb: "Heal a client email with missing articles.", how: "Tap each gap to change it. Check when it reads well.", group: "grammar", skill: "articles", coach: "quill", minutes: 4, type: "queue", filter: { kinds: ["passage"] }, count: 2 },
  { id: "spot-the-slip", title: "Spot the Slip", blurb: "One mistake is hiding. Tap it.", how: "Read, tap the wrong part, then see the fix.", group: "grammar", skill: "grammar", coach: "quill", minutes: 3, type: "queue", filter: { kinds: ["fix"] }, count: 8 },
  { id: "sentence-builder", title: "Sentence Builder", blurb: "Tap the words into a natural line.", how: "Build the sentence, then say it once.", group: "grammar", skill: "grammar", coach: "quill", minutes: 4, type: "queue", filter: { kinds: ["order"] }, count: 7 },
  { id: "gap-fill", title: "Fill the Gap", blurb: "Tenses, prepositions and pairs.", how: "Choose the word that makes the sentence right.", group: "grammar", skill: "grammar", coach: "quill", minutes: 3, type: "queue", filter: { kinds: ["gap"], skills: ["grammar", "words", "money"] }, count: 10 },

  { id: "tick-talk", title: "Tick & Talk", blurb: "Talk against the clock and tick off power words.", how: "You get a topic and six words. Each word is ticked when the app hears you say it.", group: "speaking", skill: "fluency", coach: "roo", minutes: 2, mic: true, type: "custom" },
  { id: "filler-free", title: "Filler Free", blurb: "Thirty seconds with no \"uh\", \"eh\" or \"mm\".", how: "Talk until the first filler. Beat your best time. Silence is allowed.", group: "speaking", skill: "fluency", coach: "kooka", minutes: 2, mic: true, type: "custom" },
  { id: "jargon-taboo", title: "Jargon Taboo", blurb: "Explain the term without the banned words.", how: "Speak or type. Say a banned word and you lose the round.", group: "speaking", skill: "simplify", coach: "wombat", minutes: 3, mic: true, type: "custom" },
  { id: "three-listeners", title: "Three Listeners", blurb: "One idea for a child, a client and an engineer.", how: "Explain the same thing three times. Change the words, keep the truth.", group: "speaking", skill: "simplify", coach: "wombat", minutes: 4, mic: true, type: "custom" },
  { id: "pitch-spinner", title: "Pitch Spinner", blurb: "Spin a client, a topic and a twist, then go.", how: "The wheel decides. You get ten seconds to think and forty-five to speak.", group: "speaking", skill: "structure", coach: "kooka", minutes: 3, mic: true, type: "custom" },
  { id: "brain-lock", title: "Brain Lock", blurb: "Learn a script by heart as the words fade.", how: "Read it, say it, then say it again with more words missing each time.", group: "speaking", skill: "structure", coach: "kooka", minutes: 5, mic: true, type: "custom" },
  { id: "story-retell", title: "Story Retell", blurb: "Hear a short story, then tell it your way.", how: "Listen, answer three questions, then retell it. Key points are ticked as you speak.", group: "speaking", skill: "structure", coach: "kooka", minutes: 5, mic: true, audio: true, type: "custom" },

  { id: "ear-test", title: "Ear Test", blurb: "Vest or west? Ship or sheep?", how: "Listen and pick the word you hear.", group: "listening", skill: "accent", coach: "lyra", minutes: 2, audio: true, type: "queue", filter: { kinds: ["listen"] }, count: 12 },
  { id: "echo", title: "Echo", blurb: "Copy the voice, word by word.", how: "Listen, speak, and see which words came through clearly.", group: "listening", skill: "accent", coach: "lyra", minutes: 4, mic: true, audio: true, type: "queue", filter: { kinds: ["say"] }, count: 6 },
  { id: "stress-tap", title: "Stress Tap", blurb: "Tap the strongest beat in the word.", how: "The right beat makes you easy to follow, even with an accent.", group: "listening", skill: "accent", coach: "lyra", minutes: 2, type: "queue", filter: { kinds: ["stress"] }, count: 12 },
  { id: "dictation-dash", title: "Dictation Dash", blurb: "Type exactly what you hear.", how: "Play it as often as you like. Slow it down if you need to.", group: "listening", skill: "accent", coach: "lyra", minutes: 4, audio: true, type: "queue", filter: { kinds: ["dictation"] }, count: 6 },
  { id: "aussie-decoder", title: "Aussie Decoder", blurb: "What does \"flat out\" really mean?", how: "Guess the meaning, then see if it is safe to use with clients.", group: "listening", skill: "accent", coach: "lyra", minutes: 3, type: "queue", filter: { tags: ["aussie"] }, count: 10 },
  { id: "number-talk", title: "Number Talk", blurb: "Lakh to million, fifteen or fifty, margin or markup.", how: "Hear, convert and say business numbers the Australian way.", group: "listening", skill: "money", coach: "wombat", minutes: 3, audio: true, type: "queue", filter: { tags: ["num"] }, count: 10 },

  { id: "client-chat", title: "Client Chat", blurb: "Choose what to say. Watch the client react.", how: "Five turns, three replies each. Trust goes up or down with every line.", group: "client", skill: "structure", coach: "kooka", minutes: 4, type: "custom" },
  { id: "role-play", title: "Live Role-Play", blurb: "Speak freely with an AI client.", how: "Talk or type. The client answers back, and you get a scorecard at the end. Needs the AI connection.", group: "client", skill: "structure", coach: "kooka", minutes: 6, mic: true, type: "custom" },
  { id: "jargon-buster", title: "Jargon Buster", blurb: "Pick the answer a client would understand.", how: "Tech, marketing and money terms in plain English.", group: "client", skill: "simplify", coach: "wombat", minutes: 3, type: "queue", filter: { skills: ["simplify"], kinds: ["choice"] }, count: 10 },
  { id: "pitch-puzzle", title: "Pitch Puzzle", blurb: "Put the plan in the right order.", how: "Good order makes simple English sound confident.", group: "client", skill: "structure", coach: "kooka", minutes: 3, type: "queue", filter: { facets: [":steps"] }, count: 5 },
  { id: "hook-or-snooze", title: "Hook or Snooze", blurb: "Which first line stops the scroll?", how: "Two hooks, one winner, and the reason why.", group: "client", skill: "structure", coach: "roo", minutes: 3, type: "queue", filter: { stages: ["hook"], kinds: ["choice"] }, count: 10 },
  { id: "stronger-line", title: "Stronger Line", blurb: "Two ways to say it. Pick the one that sells.", how: "Weak and strong versions of real client lines.", group: "client", skill: "structure", coach: "kooka", minutes: 3, type: "queue", filter: { kinds: ["choice"], skills: ["structure", "money"] }, count: 10 },
  { id: "boss", title: "Boss Client", blurb: "A tough client. Three hearts. No hints.", how: "Every right answer wins trust. Lose three hearts and the client walks.", group: "client", skill: "structure", coach: "roo", minutes: 4, type: "custom" },
];
export const gameById = (id: string) => GAMES.find((g) => g.id === id);
export const isSpeedGame = (g: Game) => Boolean(g.clock || g.lives);
