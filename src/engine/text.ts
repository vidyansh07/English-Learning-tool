/** Text matching for typed and spoken answers. */

const CONTRACTIONS: Record<string, string> = {
  "i'm": "i am", "you're": "you are", "we're": "we are", "they're": "they are", "he's": "he is", "she's": "she is", "it's": "it is", "that's": "that is", "there's": "there is", "here's": "here is", "what's": "what is", "who's": "who is", "let's": "let us",
  "i've": "i have", "you've": "you have", "we've": "we have", "they've": "they have", "i'll": "i will", "you'll": "you will", "we'll": "we will", "they'll": "they will", "it'll": "it will", "he'll": "he will", "she'll": "she will", "that'll": "that will",
  "i'd": "i would", "you'd": "you would", "we'd": "we would", "they'd": "they would", "he'd": "he would", "she'd": "she would",
  "don't": "do not", "doesn't": "does not", "didn't": "did not", "can't": "cannot", "won't": "will not", "isn't": "is not", "aren't": "are not", "wasn't": "was not", "weren't": "were not", "haven't": "have not", "hasn't": "has not", "hadn't": "had not", "couldn't": "could not", "wouldn't": "would not", "shouldn't": "should not",
};
const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

/** Whole number to words, with the Australian "and" (one hundred and five). */
export function numberToWords(n: number): string {
  if (n < 0) return `minus ${numberToWords(-n)}`;
  if (n < 20) return ONES[n]!;
  if (n < 100) return TENS[Math.floor(n / 10)]! + (n % 10 ? ` ${ONES[n % 10]}` : "");
  if (n < 1000) return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` and ${numberToWords(n % 100)}` : ""}`;
  for (const [size, name] of [[1e9, "billion"], [1e6, "million"], [1e3, "thousand"]] as const) {
    if (n >= size) {
      const rest = n % size;
      return `${numberToWords(Math.floor(n / size))} ${name}${rest ? (rest < 100 ? ` and ${numberToWords(rest)}` : ` ${numberToWords(rest)}`) : ""}`;
    }
  }
  return String(n);
}

function expandToken(tok: string): string {
  const money = tok.match(/^\$(\d[\d,]*(?:\.\d+)?)(k|m)?$/);
  if (money) {
    const amount = Number(money[1]!.replace(/,/g, "")) * (money[2] === "k" ? 1e3 : money[2] === "m" ? 1e6 : 1);
    return Number.isInteger(amount) ? `${numberToWords(amount)} dollars` : `${decimalWords(amount)} dollars`;
  }
  const pct = tok.match(/^(\d[\d,]*(?:\.\d+)?)%$/);
  if (pct) return `${decimalWords(Number(pct[1]!.replace(/,/g, "")))} percent`;
  if (/^\d[\d,]*(?:\.\d+)?$/.test(tok)) return decimalWords(Number(tok.replace(/,/g, "")));
  return tok;
}
export function decimalWords(n: number): string {
  const [whole, frac] = String(n).split(".");
  const w = numberToWords(Number(whole));
  return frac ? `${w} point ${[...frac].map((d) => ONES[Number(d)]).join(" ")}` : w;
}

/** Lower-case words with punctuation removed, contractions opened and numbers spelled out. */
export function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\bper cent\b/g, "percent")
    .replace(/\bok\b/g, "okay")
    .replace(/(\d),(?=\d{3})/g, "$1")
    .replace(/\$(\d+(?:\.\d+)?)\s*(thousand|million|billion)\b/g, "$1 $2 dollars")
    .split(/[\s—–]+|-(?=[a-z])/)
    .map((t) => t.replace(/^[^a-z0-9$]+|[^a-z0-9%]+$/g, ""))
    .filter(Boolean)
    .map((t) => CONTRACTIONS[t] ?? expandToken(t))
    .join(" ")
    .split(/[\s-]+/)
    .map((t) => t.replace(/[^a-z0-9']/g, ""))
    .filter(Boolean);
}

/** British/Australian and American spellings, and words that sound the same, count as equal. */
const SOUND_ALIKE = [
  ["organise", "organize"], ["organised", "organized"], ["colour", "color"], ["centre", "center"], ["enquiry", "inquiry"], ["enquiries", "inquiries"], ["programme", "program"], ["analyse", "analyze"], ["optimise", "optimize"], ["realise", "realize"], ["recognise", "recognize"], ["prioritise", "prioritize"], ["customise", "customize"], ["summarise", "summarize"], ["specialise", "specialize"], ["practise", "practice"], ["licence", "license"], ["behaviour", "behavior"], ["favourite", "favorite"], ["honour", "honor"],
  ["their", "there", "they're"], ["your", "you're"], ["its", "it's"], ["to", "too", "two"], ["for", "four"], ["right", "write"], ["our", "hour", "are"], ["buy", "by", "bye"], ["know", "no"], ["new", "knew"], ["week", "weak"], ["site", "sight"], ["cell", "sell"], ["weather", "whether"], ["where", "wear"], ["would", "wood"], ["hear", "here"], ["one", "won"], ["sale", "sail"], ["whole", "hole"], ["made", "maid"], ["piece", "peace"], ["meet", "meat"], ["be", "bee"], ["see", "sea"], ["i", "eye"], ["then", "than"], ["ad", "add"], ["ads", "adds"], ["high", "hi"], ["caught", "court"], ["sauce", "source"], ["we'll", "wheel"], ["ok", "okay"],
];
/** Everything up to here is spelling; the rest only sounds the same. */
const SPELLING_GROUPS = SOUND_ALIKE.findIndex((g) => g[0] === "their");
const canonical = new Map<string, string>(), spelling = new Map<string, string>();
for (const group of SOUND_ALIKE.slice(0, SPELLING_GROUPS)) for (const w of group) spelling.set(w, group[0]!);
for (const group of SOUND_ALIKE) for (const w of group) if (!canonical.has(w)) canonical.set(w, group[0]!);
export const same = (a: string, b: string) => a === b || (canonical.get(a) ?? a) === (canonical.get(b) ?? b);

export function editDistance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) row[j] = Math.min(prev[j]! + 1, row[j - 1]! + 1, prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = row;
  }
  return prev[b.length]!;
}

export interface WordMark { word: string; status: "ok" | "close" | "missing"; heard?: string }
export interface SpeechMatch { score: number; marks: WordMark[]; extra: string[] }

/** Align what was heard with the target sentence, word by word. */
export function matchSpeech(target: string, heard: string): SpeechMatch {
  const t = tokens(target);
  const h = tokens(heard);
  const n = t.length, m = h.length;
  const cost = (i: number, j: number) => (same(t[i]!, h[j]!) ? 0 : isClose(t[i]!, h[j]!) ? 0.6 : 1.5);
  const d: number[][] = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j * 0.9 : j === 0 ? i : 0)));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) d[i]![j] = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 0.9, d[i - 1]![j - 1]! + cost(i - 1, j - 1));
  const marks: WordMark[] = [];
  const extra: string[] = [];
  let i = n, j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && Math.abs(d[i]![j]! - (d[i - 1]![j - 1]! + cost(i - 1, j - 1))) < 1e-9) {
      const w = t[i - 1]!, x = h[j - 1]!;
      marks.unshift(same(w, x) ? { word: w, status: "ok" } : { word: w, status: isClose(w, x) ? "close" : "missing", heard: x });
      i--; j--;
    } else if (i > 0 && Math.abs(d[i]![j]! - (d[i - 1]![j]! + 1)) < 1e-9) { marks.unshift({ word: t[i - 1]!, status: "missing" }); i--; }
    else { extra.unshift(h[j - 1]!); j--; }
  }
  const points = marks.reduce((s, x) => s + (x.status === "ok" ? 1 : x.status === "close" ? 0.5 : 0), 0);
  return { score: n ? points / n : 0, marks, extra };
}
function isClose(a: string, b: string) {
  const len = Math.max(a.length, b.length);
  return len >= 4 && editDistance(a, b) / len <= 0.34;
}

/** Typed answers: forgive case, punctuation, spelling variants and one small typo in long words. */
export function typedMatch(given: string, answers: string[]): "exact" | "typo" | "no" {
  const g = tokens(given).join(" ");
  if (!g) return "no";
  for (const a of answers) if (tokensEqual(tokens(a), tokens(given))) return "exact";
  for (const a of answers) { const x = tokens(a).join(" "); if (x.length >= 6 && editDistance(x, g) === 1) return "typo"; }
  return "no";
}
const tokensEqual = (a: string[], b: string[]) => a.length === b.length && a.every((w, i) => same(w, b[i]!));

/** True when a phrase (one or more words) is spoken in the text. Allows simple endings: "book" matches "booked". */
export function mentions(text: string | string[], phrase: string): boolean {
  const t = Array.isArray(text) ? text : tokens(text);
  const p = tokens(phrase);
  if (!p.length) return false;
  // One word alone must really be that word: "two" is not in "to the clinic". Inside a phrase, "to weeks" is fine.
  const equal = p.length > 1 ? same : (a: string, b: string) => a === b || (spelling.get(a) ?? a) === (spelling.get(b) ?? b);
  for (let i = 0; i + p.length <= t.length; i++) if (p.every((w, k) => equal(t[i + k]!, w) || inflected(t[i + k]!, w))) return true;
  return false;
}
/** One spelling for organise/organize and their endings. */
const britishS = (w: string) => w.replace(/([aeiou][a-z]*[a-z])iz(e|ed|es|ing|ation|er)$/, "$1is$2").replace(/yz(e|ed|es|ing)$/, "ys$1");
function inflected(heardWord: string, baseWord: string): boolean {
  if (baseWord.length < 3) return false;
  const heard = britishS(heardWord), base = britishS(baseWord);
  const b = base.replace(/(e|y)$/, "");
  if (!heard.startsWith(b)) return false;
  return /^(e|y|s|es|ed|d|ing|ies|ied|er|ers|ly|ily)?$/.test(heard.slice(b.length)) || new RegExp(`^${b.slice(-1)}(ed|ing|er)$`).test(heard.slice(b.length));
}

export const plain = (s: string) => s.replace(/\*\*/g, "");
export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
