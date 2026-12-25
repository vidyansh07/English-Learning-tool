/**
 * The content contract. Every JSON file under src/content/data must satisfy these
 * schemas plus the cross-field rules in ./rules.ts. The app teaches English, so a
 * wrong answer key is the worst possible bug: keep the checks strict.
 */
import { z } from "zod";

export const SKILLS = ["articles", "grammar", "words", "structure", "simplify", "money", "fluency", "accent"] as const;
export const STAGES = ["intro", "discovery", "explain", "features", "money", "proof", "objection", "conclusion", "closing", "followup", "vision", "hook"] as const;
export const DOMAINS = ["ai", "marketing", "web", "care", "general"] as const;
export const CHANNELS = ["call", "video", "whatsapp", "email", "pitch"] as const;

export const Skill = z.enum(SKILLS);
export const Stage = z.enum(STAGES);
export const Domain = z.enum(DOMAINS);
export const Channel = z.enum(CHANNELS);
/** 1 = easy (A2) … 5 = hard (C1). */
export const Level = z.number().int().min(1).max(5);

const id = (prefix: string) => z.string().regex(new RegExp(`^${prefix}-[a-z0-9]+(-[a-z0-9]+)*$`), `id must look like ${prefix}-kebab-case`);
const text = (min = 1, max = 400) => z.string().trim().min(min).max(max);

/** A point a speaker should cover. `cues` are lower-case words/phrases; hearing any one of them counts. */
export const KeyPoint = z.strictObject({ label: text(2, 70), cues: z.array(text(2, 40)).min(3).max(12) });

/* ---------- Words ---------- */
export const WordEntry = z.strictObject({
  id: id("w"),
  word: text(2, 30),
  pos: z.enum(["adjective", "verb", "noun", "adverb", "linker"]),
  level: Level,
  /** Devanagari gloss, 1–4 words. */
  hindi: text(1, 40),
  meaning: text(5, 110),
  /** Tired words this one can replace, e.g. ["good", "nice"]. */
  replaces: z.array(text(2, 24)).min(1).max(4),
  synonyms: z.array(z.strictObject({ word: text(2, 30), nuance: text(5, 110) })).min(3).max(5),
  antonyms: z.array(text(2, 30)).min(1).max(3),
  /** Weak → strong, all in one grammatical slot. */
  ladder: z.array(text(2, 30)).min(3).max(4).optional(),
  collocations: z.array(text(3, 50)).min(3).max(5),
  /** Each example wraps the target word (any inflection) once in **double asterisks**. */
  examples: z.array(z.strictObject({ context: z.enum(["client", "social", "writing", "pitch"]), text: text(15, 170) })).min(3).max(4),
  watchOut: text(5, 170).optional(),
  /** Same part of speech, but clearly neither synonyms nor antonyms. */
  distractors: z.array(text(2, 30)).min(4).max(6),
});

export const Upgrade = z.strictObject({
  id: id("up"),
  weak: text(4, 40),
  strong: text(3, 30),
  alternatives: z.array(text(3, 30)).min(1).max(3),
  distractors: z.array(text(3, 30)).min(3).max(4),
  /** Contains the weak phrase exactly once. */
  sentence: text(12, 150),
  level: Level,
});

export const ConfusingPair = z.strictObject({
  id: id("cp"),
  a: text(2, 30),
  b: text(2, 30),
  difference: text(15, 240),
  /** Each has ___ once; answer is the exact form that fits, built from a or b. */
  gaps: z.array(z.strictObject({ text: text(12, 170), answer: text(2, 30), wrong: text(2, 30), why: text(5, 150) })).min(4).max(6),
  level: Level,
});

/* ---------- Grammar ---------- */
export const Drill = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("gap"), text: text(10, 180), options: z.array(text(1, 40)).min(2).max(4), answer: text(1, 40), why: text(8, 190), level: Level }),
  /** `wrong` has exactly one mistake. `badPart` is the shortest wrong span inside `wrong`; `goodPart` replaces it to give `right`. */
  z.strictObject({ kind: z.literal("fix"), wrong: text(10, 170), right: text(8, 180), badPart: text(1, 50), goodPart: z.string().max(50), why: text(8, 190), level: Level }),
  /** Learner rebuilds the sentence from its words. Only one natural order may be possible. */
  z.strictObject({ kind: z.literal("order"), sentence: text(12, 90), why: text(8, 190), level: Level }),
]);

export const GRAMMAR_GROUPS = ["articles", "prepositions", "tenses", "agreement", "word-order", "questions", "verb-patterns", "nouns", "indian-english", "connecting"] as const;
export const GrammarRule = z.strictObject({
  id: id("g"),
  group: z.enum(GRAMMAR_GROUPS),
  title: text(5, 70),
  level: Level,
  /** The whole rule in one or two short sentences. */
  rule: text(15, 260),
  /** Why a Hindi speaker slips here. */
  hindiSpeakers: text(15, 260),
  memoryTrick: text(8, 190),
  right: z.array(text(8, 150)).min(3).max(6),
  wrongRight: z.array(z.strictObject({ wrong: text(5, 150), right: text(5, 150) })).min(3).max(5),
  drills: z.array(Drill).min(8).max(18),
});

/** `text` marks each blank as [[answer]] where answer is a, an, the or – (en dash = no article). Keep the case, e.g. [[The]]. */
export const ArticlePassage = z.strictObject({
  id: id("ap"),
  title: text(4, 60),
  domain: Domain,
  level: Level,
  text: text(120, 700),
  /** One reason per blank, in order. */
  reasons: z.array(text(6, 130)).min(5).max(12),
});

/* ---------- Blueprints ---------- */
export const SLOTS = ["name", "role", "business", "city", "service", "audience", "problem", "project", "solution", "result", "stack", "price", "vision", "client"] as const;
export const Blueprint = z.strictObject({
  id: id("b"),
  title: text(5, 70),
  stage: Stage,
  channel: Channel,
  domain: Domain,
  level: Level,
  /** Target speaking (or reading) time. */
  seconds: z.number().int().min(10).max(180),
  goal: text(10, 150),
  when: text(10, 170),
  steps: z.array(z.strictObject({ label: text(2, 40), purpose: text(8, 140), starter: text(5, 120) })).min(3).max(6),
  /** Natural spoken (or written) English. May use {slots}. */
  script: text(60, 1500),
  /** Appear in the script exactly as written here. */
  powerWords: z.array(text(3, 40)).min(4).max(8),
  swaps: z.array(z.strictObject({ weak: text(3, 110), strong: text(3, 130), why: text(8, 150) })).min(3).max(4),
  keyPoints: z.array(KeyPoint).min(3).max(6),
  mistakes: z.array(text(8, 150)).min(2).max(4),
  /** The task as said to the learner. */
  prompt: text(10, 220),
});

/* ---------- Jargon ---------- */
export const JargonEntry = z.strictObject({
  id: id("j"),
  term: text(2, 40),
  category: z.enum(["ai", "web", "marketing", "finance", "care", "data"]),
  level: Level,
  hindi: text(1, 60),
  plain: text(10, 150),
  analogy: text(15, 200),
  /** One line you could say to a client. */
  clientLine: text(15, 200),
  /** A confusing, jargon-heavy version. */
  confusing: text(15, 200),
  /** Words you may NOT use while explaining it (Taboo rules), lower case. */
  taboo: z.array(text(2, 24)).min(3).max(5),
  /** Wrong but believable plain meanings. */
  wrongMeanings: z.array(text(10, 150)).length(3),
});

/* ---------- Stories ---------- */
export const Story = z.strictObject({
  id: id("s"),
  title: text(4, 60),
  domain: Domain,
  stage: Stage,
  level: Level,
  takeaway: text(10, 180),
  paragraphs: z.array(text(60, 520)).min(3).max(6),
  vocab: z.array(z.strictObject({ word: text(2, 30), meaning: text(5, 110) })).min(4).max(7),
  questions: z.array(z.strictObject({ q: text(8, 150), options: z.array(text(1, 110)).length(4), answer: z.number().int().min(0).max(3), why: text(8, 170) })).min(3).max(5),
  keyPoints: z.array(KeyPoint).min(4).max(6),
});

/* ---------- Client bots ---------- */
export const Persona = z.strictObject({
  id: id("p"),
  name: text(2, 30),
  role: text(3, 60),
  business: text(3, 70),
  domain: Domain,
  mood: z.enum(["friendly", "busy", "sceptical", "confused", "price-focused", "technical", "nervous", "chatty"]),
  /** How this client talks and what they care about; also used to brief the live AI. */
  style: text(20, 260),
  wants: text(8, 150),
  worries: text(8, 150),
  /** Which drawing to use. */
  animal: z.enum(["koala", "emu", "quokka", "possum", "galah", "goanna", "dingo", "penguin", "bilby", "cockatoo", "numbat", "crocodile"]),
  difficulty: Level,
});
export const Scenario = z.strictObject({
  id: id("sc"),
  title: text(4, 70),
  persona: id("p"),
  stage: Stage,
  domain: Domain,
  level: Level,
  brief: text(20, 280),
  goal: text(8, 150),
  turns: z.array(z.strictObject({
    client: text(5, 280),
    /** Exactly one option has quality 2 (best); the rest are 1 (okay) or 0 (harmful). */
    options: z.array(z.strictObject({ text: text(8, 280), quality: z.union([z.literal(0), z.literal(1), z.literal(2)]), why: text(8, 200), reaction: text(2, 170) })).length(3),
    keyPoints: z.array(KeyPoint).min(1).max(3),
  })).min(4).max(6),
  win: text(8, 220),
  lose: text(8, 220),
});

/* ---------- Accent ---------- */
export const SoundLesson = z.strictObject({
  id: id("a"),
  title: text(3, 60),
  group: z.enum(["consonant", "vowel", "stress", "rhythm", "linking", "aussie", "intonation"]),
  symbol: text(1, 24).optional(),
  level: Level,
  /** Why it matters for a Hindi speaker talking to Australians. */
  why: text(15, 260),
  mouth: z.array(text(5, 170)).min(2).max(5),
  aussieNote: text(8, 220).optional(),
  words: z.array(text(2, 30)).min(8).max(14),
  sentences: z.array(text(10, 110)).min(5).max(8),
  pairs: z.array(z.strictObject({ a: text(1, 20), b: text(1, 20) })).max(12),
});
export const StressWord = z.strictObject({
  id: id("st"),
  word: text(4, 24),
  /** Lower-case spelling chunks that join to the word. */
  syllables: z.array(text(1, 10)).min(2).max(7),
  /** 0-based index of the main stress in Australian English. */
  stress: z.number().int().min(0).max(6),
  /** A second stress that is also common in Australia. Such words are listed but never quizzed. */
  alsoHeard: z.number().int().min(0).max(6).optional(),
  sentence: text(10, 120),
  note: text(5, 150).optional(),
  level: Level,
});
export const AussiePhrase = z.strictObject({
  id: id("au"),
  phrase: text(2, 50),
  meaning: text(4, 120),
  example: text(10, 160),
  use: z.enum(["client-safe", "casual-only", "understand-only"]),
  wrongMeanings: z.array(text(4, 120)).length(3),
});

/* ---------- Phrases, social, exam ---------- */
export const Phrase = z.strictObject({
  id: id("ph"),
  text: text(12, 130),
  stage: Stage,
  domain: Domain,
  level: Level,
  /** What people often say instead: weaker, longer or incorrect. */
  insteadOf: text(4, 150),
  tip: text(6, 150),
  hindi: text(4, 170),
});
export const TrendWord = z.strictObject({
  id: id("t"),
  word: text(2, 30),
  meaning: text(6, 130),
  platform: z.enum(["instagram", "linkedin", "youtube", "everywhere"]),
  /** 1 = still fresh, 3 = everybody is tired of it. */
  tiredness: z.number().int().min(1).max(3),
  fresher: z.array(text(2, 50)).min(2).max(4),
  tiredExample: text(10, 170),
  fresherExample: text(10, 170),
});
export const Hook = z.strictObject({
  id: id("h"),
  type: z.enum(["question", "number", "mistake", "story", "contrast", "how-to", "myth", "promise"]),
  domain: Domain,
  weak: text(8, 130),
  strong: text(8, 130),
  pattern: text(6, 130),
  why: text(8, 170),
  level: Level,
});
export const Rewrite = z.strictObject({
  id: id("r"),
  title: text(4, 70),
  domain: Domain,
  rough: text(20, 320),
  versions: z.strictObject({ instagram: text(20, 420), whatsapp: text(15, 320), email: text(40, 700), pitch: text(20, 420) }),
  notice: z.array(text(8, 170)).min(2).max(4),
});
export const ExamTask = z.strictObject({
  id: id("x"),
  /** 1 quick answers · 2 explain a project · 3 numbers and money · 4 handle a tough client · 5 conclude and close */
  part: z.number().int().min(1).max(5),
  prompt: text(15, 320),
  prepSeconds: z.number().int().min(5).max(60),
  talkSeconds: z.number().int().min(20).max(120),
  level: Level,
  keyPoints: z.array(KeyPoint).min(2).max(5),
  modelAnswer: text(60, 1100),
});

export const PACKS = {
  words: WordEntry,
  upgrades: Upgrade,
  pairs: ConfusingPair,
  grammar: GrammarRule,
  passages: ArticlePassage,
  blueprints: Blueprint,
  jargon: JargonEntry,
  stories: Story,
  personas: Persona,
  scenarios: Scenario,
  sounds: SoundLesson,
  stress: StressWord,
  aussie: AussiePhrase,
  phrases: Phrase,
  trends: TrendWord,
  hooks: Hook,
  rewrites: Rewrite,
  exam: ExamTask,
} as const;
export type PackName = keyof typeof PACKS;

export type Skill = z.infer<typeof Skill>;
export type Stage = z.infer<typeof Stage>;
export type Domain = z.infer<typeof Domain>;
export type Channel = z.infer<typeof Channel>;
export type KeyPoint = z.infer<typeof KeyPoint>;
export type WordEntry = z.infer<typeof WordEntry>;
export type Upgrade = z.infer<typeof Upgrade>;
export type ConfusingPair = z.infer<typeof ConfusingPair>;
export type Drill = z.infer<typeof Drill>;
export type GrammarRule = z.infer<typeof GrammarRule>;
export type ArticlePassage = z.infer<typeof ArticlePassage>;
export type Slot = (typeof SLOTS)[number];
export type Blueprint = z.infer<typeof Blueprint>;
export type JargonEntry = z.infer<typeof JargonEntry>;
export type Story = z.infer<typeof Story>;
export type Persona = z.infer<typeof Persona>;
export type Scenario = z.infer<typeof Scenario>;
export type SoundLesson = z.infer<typeof SoundLesson>;
export type StressWord = z.infer<typeof StressWord>;
export type AussiePhrase = z.infer<typeof AussiePhrase>;
export type Phrase = z.infer<typeof Phrase>;
export type TrendWord = z.infer<typeof TrendWord>;
export type Hook = z.infer<typeof Hook>;
export type Rewrite = z.infer<typeof Rewrite>;
export type ExamTask = z.infer<typeof ExamTask>;
export type PackItem<P extends PackName> = z.infer<(typeof PACKS)[P]>;
