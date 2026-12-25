/** "a or an?" with the reason in words, for the checker on the grammar pages. */
import { articleFor } from "@/engine/grammar-check";
import { numberToWords } from "@/engine/text";

const LETTER_NAMES: Record<string, string> = { A: "ay", B: "bee", C: "see", D: "dee", E: "ee", F: "eff", G: "jee", H: "aitch", I: "eye", J: "jay", K: "kay", L: "ell", M: "em", N: "en", O: "oh", P: "pee", Q: "kyoo", R: "ar", S: "ess", T: "tee", U: "yoo", V: "vee", W: "double-yoo", X: "ex", Y: "why", Z: "zed" };
/** Business abbreviations people type in small letters. Ones without a vowel letter ("crm") are spotted by themselves. */
const ABBREVIATIONS = new Set("ai api ui ux seo sem ndis faq roi ceo cfo cto coo eofy abn acn ato erp ios iot usp usa us uk eu saas roas sil aws hr url oem okr eta ebitda apr cpa mba rag".split(" "));
const AS_WORD = new Set(["SAAS", "LAN", "NASA", "ROAS", "SIM", "SIL", "RAG", "NAPLAN", "LOL"]);
/** Words the quick engine rule reads by letter but people say with "yoo" (a ute), or the other way round. */
const LIKE_YOU = /^(ute|utes|ubiquit|utop|ukulele|uranium|unanim)/i, REALLY_VOWEL = /^(unidentif)/i;

export interface ArticleAnswer { article: "a" | "an"; /** Tidied input, e.g. "NDIS plan". */ phrase: string; reason: string; /** The spelling points the wrong way: worth remembering. */ surprise: boolean }

export function explainArticle(input: string): ArticleAnswer | null {
  let phrase = input.trim().replace(/\s+/g, " ").replace(/^(a|an|the)\s+(?=\S)/i, "");
  let first = phrase.split(" ")[0]!.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, "");
  if (!first) return null;

  const digits = first.match(/^\d[\d,]*/)?.[0].replace(/,/g, "");
  if (digits && digits.length < 13) {
    const said = numberToWords(Number(digits)), article = articleFor(said);
    return { article, phrase, reason: `You say "${said}". It starts with a ${soundOf(article)} sound.`, surprise: article === "an" };
  }
  const low = first.toLowerCase();
  if (first === low && low.length >= 2 && low.length <= 6 && (ABBREVIATIONS.has(low) || (low.length <= 5 && !/[aeiouy]/.test(low)))) {
    const upper = low === "ios" ? "iOS" : low === "saas" ? "SaaS" : low.toUpperCase();
    phrase = upper + phrase.slice(phrase.toLowerCase().indexOf(low) + low.length);
    first = upper;
  }
  const letters = first.replace(/[^A-Za-z]/g, ""), upper = letters.toUpperCase();
  if ((letters === upper && letters.length >= 2 && letters.length <= 6) || first === "iOS" || upper === "SAAS") {
    const article = first === "iOS" ? "an" : articleFor(letters), looks = /^[AEIOU]/.test(upper) ? "an" : "a";
    if (AS_WORD.has(upper)) return { article, phrase, reason: `People say ${first} as one word. It starts with a ${soundOf(article)} sound.`, surprise: looks !== article };
    return { article, phrase, reason: `You say the letter ${upper[0]} as "${LETTER_NAMES[upper[0]!]}". That starts with a ${soundOf(article)} sound.`, surprise: looks !== article };
  }
  const article = LIKE_YOU.test(first) ? "a" : REALLY_VOWEL.test(first) ? "an" : articleFor(first);
  const vowelLetter = /^[aeiou]/i.test(first), word = first.charAt(0).toUpperCase() + first.slice(1);
  if (article === "an" && !vowelLetter) return { article, phrase, reason: `The ${low[0]} is silent. You hear a vowel sound first.`, surprise: true };
  if (article === "a" && vowelLetter) return { article, phrase, reason: `"${word}" starts like "${/^o/i.test(first) ? "won" : "you"}". That is a consonant sound.`, surprise: true };
  return { article, phrase, reason: `"${word}" starts with a ${soundOf(article)} sound.`, surprise: false };
}
const soundOf = (a: "a" | "an") => (a === "an" ? "vowel" : "consonant");
