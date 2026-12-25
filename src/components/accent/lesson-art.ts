/** Pictures for lessons that are not about the mouth. Plain data, so server pages can ask what exists. */
export interface Tune { say: string; words: string[]; /** Height of the voice under each word, 0 low to 1 high: start and end. */ line: [number, number][]; note: string }
export const TUNES: Record<string, Tune[]> = {
  "a-falling-tone": [{ say: "The total is four thousand dollars.", words: ["The total is", "four thousand", "dollars"], line: [[0.45, 0.5], [0.6, 0.72], [0.85, 0.05]], note: "Sure: the voice drops at the end." }],
  "a-rising-tone": [{ say: "Does that make sense?", words: ["Does that", "make", "sense?"], line: [[0.42, 0.38], [0.36, 0.34], [0.4, 0.95]], note: "A question: the voice climbs at the end." }],
  "a-list-tone": [{ say: "It answers calls, books jobs, and sends invoices.", words: ["calls,", "jobs,", "invoices"], line: [[0.4, 0.78], [0.42, 0.8], [0.82, 0.05]], note: "Up, up, then down: the list is finished." }],
};
export interface Beat { say: string; syllables: string[]; stress: number; note: string }
export const BEATS: Record<string, Beat[]> = {
  "a-word-stress-basics": [{ say: "develop", syllables: ["de", "vel", "op"], stress: 1, note: "not DE-ve-lop" }, { say: "revenue", syllables: ["rev", "e", "nue"], stress: 0, note: "not re-VE-nue" }],
  "a-noun-verb-stress": [{ say: "a record", syllables: ["rec", "ord"], stress: 0, note: "a record: the thing" }, { say: "to record", syllables: ["re", "cord"], stress: 1, note: "to record: the action" }],
  "a-compound-stress": [{ say: "booking system", syllables: ["book", "ing", "sys", "tem"], stress: 0, note: "one thing, one strong beat" }],
  "a-teen-or-ty": [{ say: "fifteen", syllables: ["fif", "teen"], stress: 1, note: "15: long, ends in n" }, { say: "fifty", syllables: ["fif", "ty"], stress: 0, note: "50: short ending" }],
};
/** Words drawn by weight: bigger = stronger. */
export interface Flow { say: string; parts: { t: string; k?: "strong" | "weak" | "join" | "pause" }[]; note: string }
export const FLOWS: Record<string, Flow[]> = {
  "a-strong-and-weak-words": [{ say: "I can send it to you at the end of the day.", parts: [{ t: "I can", k: "weak" }, { t: "send", k: "strong" }, { t: "it to you at the", k: "weak" }, { t: "end", k: "strong" }, { t: "of the", k: "weak" }, { t: "day", k: "strong" }], note: "Three strong words. The small ones shrink between them." }],
  "a-thought-groups": [{ say: "Last month, we tested it with one clinic, and it worked.", parts: [{ t: "Last month" }, { t: "", k: "pause" }, { t: "we tested it with one clinic" }, { t: "", k: "pause" }, { t: "and it worked" }], note: "One idea, one breath. Stay silent in the gap." }],
  "a-link-consonant-to-vowel": [{ say: "pick it up", parts: [{ t: "pick" }, { t: "", k: "join" }, { t: "it" }, { t: "", k: "join" }, { t: "up" }], note: "It sounds like pi-ki-tup." }],
  "a-linking-r": [{ say: "more apps", parts: [{ t: "more" }, { t: "r", k: "join" }, { t: "apps" }], note: "The r comes back to join the words: maw-rapps." }],
  "a-soft-t": [{ say: "better", parts: [{ t: "be" }, { t: "tt", k: "weak" }, { t: "er" }], note: "You often hear a quick, soft d: bedda." }],
  "a-casual-short-forms": [{ say: "We're gonna call them.", parts: [{ t: "going to", k: "weak" }, { t: "gonna", k: "strong" }], note: "Good to hear. Not for a proposal." }],
  "a-s-or-z-endings": [{ say: "jobs", parts: [{ t: "job" }, { t: "z", k: "strong" }], note: "jobs: voice on" }, { say: "shops", parts: [{ t: "shop" }, { t: "s", k: "strong" }], note: "shops: voice off" }, { say: "prices", parts: [{ t: "pric" }, { t: "iz", k: "strong" }], note: "prices: one more beat" }],
  "a-final-consonant-groups": [{ say: "asked", parts: [{ t: "aah" }, { t: "skt", k: "strong" }], note: "asked: one beat, all three sounds" }, { say: "costs", parts: [{ t: "co" }, { t: "sts", k: "strong" }], note: "costs: a light t in the middle" }],
  "a-starting-consonant-groups": [{ say: "school", parts: [{ t: "sss", k: "strong" }, { t: "chool" }], note: "school: nothing before the s" }, { say: "plan", parts: [{ t: "pl", k: "strong" }, { t: "an" }], note: "plan: two sounds, one move" }],
  "a-near-or-square": [{ say: "near", parts: [{ t: "ni", k: "strong" }, { t: "uh", k: "weak" }], note: "near: relax at the end, no r" }, { say: "square", parts: [{ t: "squ" }, { t: "ehh", k: "strong" }], note: "square: hold it, no r" }],
};
export const hasArt = (id: string, mouth: boolean) => mouth || id in TUNES || id in BEATS || id in FLOWS;
