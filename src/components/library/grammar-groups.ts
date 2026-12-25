import type { GrammarRule } from "@/content/schema";

/** Articles come first: they are the learner's most common slip. */
export const GROUPS: { id: GrammarRule["group"]; title: string; line: string }[] = [
  { id: "articles", title: "a, an, the, or nothing", line: "Hindi has no words like these, so your ear gets no warning. Take the rules in order." },
  { id: "prepositions", title: "Prepositions", line: "At, on, in, for, since: small words that join the rest." },
  { id: "tenses", title: "Tenses", line: "What happened, what is true now, what comes next." },
  { id: "agreement", title: "He needs, they need", line: "Make the verb match the person or thing." },
  { id: "verb-patterns", title: "Verb patterns", line: "What comes after explain, suggest, want and avoid." },
  { id: "word-order", title: "Word order", line: "Where each word sits in a natural sentence." },
  { id: "questions", title: "Questions", line: "Ask clearly, and ask politely." },
  { id: "nouns", title: "Nouns", line: "Things you can count, and things you can't." },
  { id: "connecting", title: "Joining ideas", line: "If, although, than, which means." },
  { id: "indian-english", title: "Phrases that travel badly", line: "Normal in India, confusing in Australia." },
];
export const groupOf = (id: string) => GROUPS.find((g) => g.id === id)!;
/** Endings like "-s" and "-ing" must not break across lines after the hyphen. */
export const keepTogether = (t: string) => t.replace(/(^|\s)-(?=\w)/g, "$1-\u2060");
