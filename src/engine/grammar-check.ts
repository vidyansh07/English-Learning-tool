/**
 * Free, offline check for the mistakes Hindi speakers make most in business English.
 * It only reports patterns that are wrong in every normal reading, so it stays quiet
 * when unsure. Each rule points at a grammar tag, which feeds the stuck radar.
 */
import { MORE } from "./grammar-more";

export interface Correction { wrong: string; right: string; why: string; tag: string; index: number }

const VOWEL_SOUND = /^(hour|honest|honou?r|heir|unidentif|unimpress|unimport|unimagin)/i;
const CONSONANT_SOUND = /^(uni(?!n|m|dentif)|unanim|ubiquit|utop|ukulele|uranium|utes?\b|use|usu|user|util|eu|ewe|one(?!r)|once|u\b)/i;
/** Letters whose NAME starts with a vowel sound: "an SEO report", "an NDIS plan". */
const LETTER_VOWEL = new Set("AEFHILMNORSX".split(""));
/** Acronyms said as words, not letter by letter. */
const SAID_AS_WORD: Record<string, "a" | "an"> = { SAAS: "a", LAN: "a", NASA: "a", ROAS: "a", SIM: "a", SIL: "a", RAG: "a", NAPLAN: "a", SQL: "an", FAQ: "an", LOL: "an" };

export function articleFor(word: string): "a" | "an" {
  const letter = word.match(/^([A-Za-z])-/)?.[1]?.toUpperCase(); // an X-ray, a U-turn
  if (letter && letter !== "E") return LETTER_VOWEL.has(letter) ? "an" : "a";
  const w = word.replace(/[^A-Za-z0-9]/g, "");
  if (!w) return "a";
  if (/^\d/.test(w)) return /^(8|(11|18)(\d{3})*(?!\d))/.test(w) ? "an" : "a";
  const upper = w.toUpperCase();
  if (upper in SAID_AS_WORD && w !== w.toLowerCase()) return SAID_AS_WORD[upper]!;
  if (w.length >= 2 && w.length <= 5 && w === upper) return LETTER_VOWEL.has(w[0]!) ? "an" : "a";
  if (VOWEL_SOUND.test(w)) return "an";
  if (CONSONANT_SOUND.test(w)) return "a";
  return /^[aeiou]/i.test(w) ? "an" : "a";
}

type Fix = string | ((...m: string[]) => string | null);
interface Rule { re: RegExp; fix: Fix; why: string; tag: string; /** Skip when this matches the text just before. */ notAfter?: RegExp }
/** After these words the verb has no -s: "does it cost", "let it run", "if it have" is left alone. */
const HELPER = /\b(does|did|do|can|could|will|would|should|may|might|must|let|lets|make|makes|made|help|helps|have|had|see|saw|watch|suggest|suggested)\s+$/i;
const NO_PLURAL: Record<string, string> = { advices: "advice", informations: "information", feedbacks: "feedback", softwares: "software", equipments: "equipment", furnitures: "furniture", progresses: "progress", knowledges: "knowledge", researches: "research", homeworks: "homework", traffics: "traffic" };
const COUNT_NOUN = "website|app|chatbot|agent|dashboard|system|tool|report|proposal|quote|demo|meeting|call|landing page|campaign|plan|strategy|prototype|platform|funnel|workflow|video|reel|logo|business|company|startup|team|solution|product";
const JOB = "developer|designer|founder|consultant|marketer|engineer|freelancer|manager|director|entrepreneur|copywriter|strategist|accountant|provider|specialist";
const ENDS = "(?=\\s*(?:[.,!?;]|$|\\b(?:for|to|that|which|who|with|in|on|at|and|but|so|because|from|by|last|this|next|where|when|yesterday|today|tomorrow|using)\\b))";
const ADJ = "(?:(?:AI|SaaS|new|small|simple|big|custom|smart|quick|free|short|better|good|great|digital|mobile|online|clear|weekly|monthly)\\s+)?";
const keepCase = (from: string, to: string) => (/^[A-Z]/.test(from) ? to[0]!.toUpperCase() + to.slice(1) : to);

const RULES: Rule[] = [
  { re: /\b(discuss(?:ed|ing|es)?) about\b/gi, fix: (_, a) => a, why: "\"Discuss\" already means \"talk about\". Do not add \"about\".", tag: "g-prepositions" },
  { re: /\b(explain(?:ed)?) (me|you|him|them|us) (the|this|that|how|why|what|my|our|your)\b/gi, fix: (_, a, b, c) => `${a} ${c}`, why: "You explain something TO someone: \"explain it to me\".", tag: "g-verb-patterns" },
  { re: /\bsuggest(ed)? (me|you|him|them|us) to\b/gi, fix: (_, ed, who) => `suggest${ed ?? ""} that ${({ me: "I", you: "you", him: "he", them: "they", us: "we" } as Record<string, string>)[who!.toLowerCase()]}`, why: "Say \"suggest that you…\" or \"suggest doing…\".", tag: "g-verb-patterns" },
  { re: /\b(revert(?:ed)?) back\b/gi, fix: (_, a) => (a!.toLowerCase() === "reverted" ? "replied" : "reply"), why: "In Australia \"revert\" means \"go back to how it was\". Say \"reply\" or \"get back to you\".", tag: "g-indian-english" },
  { re: /\bdo the needful\b/gi, fix: "do what's needed", why: "Australian clients may not know this phrase. Say exactly what you need.", tag: "g-indian-english" },
  { re: /\bprepone(d)?\b/gi, fix: (_, d) => (d ? "moved forward" : "move forward"), why: "\"Prepone\" is Indian English. Say \"bring forward\" or \"move earlier\".", tag: "g-indian-english" },
  { re: /\b[Mm]yself ([A-Z][a-z]+)\b/g, fix: (_, n) => `I'm ${n}`, why: "Start with \"I'm\", not \"Myself\".", tag: "g-indian-english" },
  { re: /\b(?:what is|what's) your good name\b/gi, fix: "what's your name", why: "\"Good name\" comes from Hindi. Say \"your name\".", tag: "g-indian-english" },
  { re: /\bout of station\b/gi, fix: "out of town", why: "Say \"out of town\" or \"away\".", tag: "g-indian-english" },
  { re: /\bI am having (a |an |the |two |three |some |many |good |lots of |\d+ )(?!meeting|call|chat|coffee|lunch|break|look|trouble|problem|issue)/gi, fix: (_, a) => `I have ${a}`, why: "\"Have\" for owning or holding something stays simple: \"I have\".", tag: "g-tenses" },
  { re: /\b(we|they|you) are having (a |an |the |two |three |some |many |lots of |\d+ )(?!meeting|call|chat|coffee|lunch|break|look|trouble|problem|issue|good time|great time)/gi, fix: (_, p, a) => `${p} have ${a}`, why: "\"Have\" for owning something stays simple: \"we have\".", tag: "g-tenses" },
  { re: /\bI am (?:knowing|understanding|believing|wanting|needing|agreeing)\b/gi, fix: (m) => `I ${m!.split(" ")[2]!.toLowerCase().replace(/ing$/, "").replace(/^(believ|agre)$/, "$1e")}`, why: "Verbs for thinking and wanting do not take \"-ing\" here.", tag: "g-tenses" },
  { re: /\bI am agree\b/gi, fix: "I agree", why: "\"Agree\" is a verb: \"I agree\".", tag: "g-tenses" },
  { re: /\bdid(n't| not) (went|came|made|got|had|gave|told|said|took|saw|built|sent|bought|wrote|wanted|worked|used|created|launched|started|called|asked)\b/gi, fix: (_, n, v) => `did${n ?? ""} ${({ went: "go", came: "come", made: "make", got: "get", had: "have", gave: "give", told: "tell", said: "say", took: "take", saw: "see", built: "build", sent: "send", bought: "buy", wrote: "write", created: "create", used: "use" } as Record<string, string>)[v!.toLowerCase()] ?? v!.toLowerCase().replace(/ed$/, "")}`, why: "After \"did\", use the base verb. \"Did\" already shows the past.", tag: "g-tenses" },
  { re: /\bsince (\d+|two|three|four|five|six|seven|eight|nine|ten|many|several|a few|last few) (years?|months?|weeks?|days?|hours?)\b(?! ago)/gi, fix: (_, n, u) => `for ${n!.toLowerCase() === "last few" ? "the last few" : n} ${u}`, why: "Use \"for\" with a length of time and \"since\" with a starting point.", tag: "g-tenses" },
  { re: /\b(he|she|it) don't\b/gi, fix: (_, p) => `${p} doesn't`, why: "He, she and it take \"doesn't\".", tag: "g-agreement" },
  { re: /\b(he|she|it) (have|do|need|want|help|make|work|give|save|cost|take|run)\b(?=\s+(?:a|an|the|to|you|me|us|them|your|our|my|more|less|time|money|for|with|\d))/gi, fix: (_, p, v) => `${p} ${v === "have" ? "has" : v === "do" ? "does" : `${v}s`}`, why: "With he, she and it, add -s: \"it saves\".", tag: "g-agreement", notAfter: HELPER },
  { re: /\bone of (my|our|the|your|their) (client|customer|project|tool|product|friend|competitor|service|app|feature)\b(?!s)/gi, fix: (_, a, n) => `one of ${a} ${n}s`, why: "\"One of\" needs a plural: one of my clients.", tag: "g-agreement" },
  { re: /\b(every|each) (clients|customers|businesses|projects|months|weeks|days|leads|posts|users)( (?:want|need|ask|get|pay|look|work|start|come))?\b/gi, fix: (_, a, n, v) => `${a} ${n!.replace(/sses$/, "ss").replace(/s$/, "")}${v && !/undefined/.test(v) ? `${v}s` : ""}`, why: "\"Every\" and \"each\" take a singular noun: every client wants…", tag: "g-agreement" },
  { re: /\bmore (better|easier|faster|cheaper|bigger|stronger|simpler|quicker|smarter|clearer|safer)\b/gi, fix: (_, a) => a!, why: "Use \"-er\" or \"more\", never both.", tag: "g-connecting" },
  { re: /\bmost (best|easiest|fastest|cheapest|biggest|strongest|simplest)\b/gi, fix: (_, a) => a!, why: "Use \"-est\" or \"most\", never both.", tag: "g-connecting" },
  { re: /\b(looking forward to) (meet|hear|see|work|speak|talk|discuss|start)\b/gi, fix: (_, a, v) => `${a} ${v}ing`, why: "After \"look forward to\", use -ing: \"looking forward to meeting you\".", tag: "g-verb-patterns" },
  { re: new RegExp(`\\b(${Object.keys(NO_PLURAL).join("|")})\\b`, "gi"), fix: (_, n) => NO_PLURAL[n!.toLowerCase()]!, why: "This word has no plural in English. Say \"some feedback\" or \"two pieces of advice\".", tag: "g-nouns" },
  { re: new RegExp(`\\ban? (feedback|advice|information|software|equipment|progress|traffic|revenue|research|content)${ENDS}`, "gi"), fix: (_, n) => `some ${n}`, why: "You cannot count this word, so no \"a\" or \"an\". Say \"some\".", tag: "g-articles" },
  { re: new RegExp(`\\b(I am|I'm|he is|he's|she is|she's) (${JOB})${ENDS}`, "gi"), fix: (_, a, j) => `${a} ${articleFor(j!)} ${j}`, why: "A job needs \"a\" or \"an\": \"I'm a developer\".", tag: "g-articles" },
  { re: new RegExp(`(?<![-\\w])(built|build|made|make|makes|making|created|create|launched|designed|develop|developed|need|sent|booked|have) ${ADJ}(${COUNT_NOUN})${ENDS}`, "gi"), fix: (m, v) => { const rest = m!.slice(v!.length + 1); return `${v} ${articleFor(rest.split(" ")[0]!)} ${rest}`; }, why: "One countable thing needs a, an or the in front of it.", tag: "g-articles" },
  { re: /\b(in|on) (the )?(Instagram)\b(?=.*\bposted\b)/gi, fix: "on Instagram", why: "Say \"on Instagram\": no \"the\", and \"on\" for platforms.", tag: "g-articles" },
  { re: /\bin (Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b(?!'s)/gi, fix: (_, d) => `on ${d}`, why: "Use \"on\" with days.", tag: "g-prepositions" },
  { re: /\bon (January|February|March|April|May|June|July|August|September|October|November|December)\b(?! \d)/g, fix: (_, m) => `in ${m}`, why: "Use \"in\" with months.", tag: "g-prepositions" },
  { re: /\bdepends? of\b/gi, fix: (m) => m!.replace(/of$/i, "on"), why: "It is \"depend on\".", tag: "g-prepositions" },
  { re: /\bmarried with\b/gi, fix: "married to", why: "It is \"married to\".", tag: "g-prepositions" },
  { re: /\bgood in (?=\w+ing\b|marketing|design|sales|coding|English)/gi, fix: "good at ", why: "It is \"good at\" a skill.", tag: "g-prepositions" },
  { re: /\b(although|even though)\b([^.!?]{3,80}?),? but\b/gi, fix: (_, a, mid) => `${a}${mid},`, why: "Use \"although\" or \"but\", not both.", tag: "g-connecting" },
  { re: /(^|[.!?]\s+)(because)\b([^.!?,'"]{3,80}),? so (?=(?:we|I|you|they|it|he|she) )/gi, fix: (_, p, a, mid) => `${p}${a}${mid}, `, why: "Use \"because\" or \"so\", not both.", tag: "g-connecting" },
  { re: /\bcan able to\b/gi, fix: "can", why: "Use \"can\" or \"am able to\", not both.", tag: "g-verb-patterns" },
  { re: /\b(must|should|can|could|will|would|may|might) to\b(?= [a-z]+\b)(?! be continued)/gi, fix: (_, a) => a!, why: "After can, will, should and must, use the verb without \"to\".", tag: "g-verb-patterns" },
  { re: /\b(enjoy|avoid|finish|consider) to (\w+)\b/gi, fix: (_, a, v) => `${a} ${v!.replace(/e$/, "")}ing`, why: "After this verb, use -ing.", tag: "g-verb-patterns" },
  { re: /\bpeoples\b/gi, fix: "people", why: "\"People\" is already plural.", tag: "g-nouns" },
  { re: /\bmuch (clients|customers|people|leads|projects|calls|posts|users|ideas|problems|hours)\b/gi, fix: (_, n) => `many ${n}`, why: "Use \"many\" with things you can count.", tag: "g-nouns" },
  { re: /\bless (clients|customers|people|leads|projects|calls|posts|users|problems|hours|clicks)\b/gi, fix: (_, n) => `fewer ${n}`, why: "Use \"fewer\" with things you can count.", tag: "g-nouns" },
];

const ALL: Rule[] = [...RULES, ...MORE];

export function checkGrammar(text: string): Correction[] {
  const out: Correction[] = [];
  for (const rule of ALL) {
    for (const m of text.matchAll(rule.re)) {
      const index = m.index!;
      if (rule.notAfter?.test(text.slice(0, index))) continue;
      const fixed = typeof rule.fix === "string" ? rule.fix : rule.fix(...(m as unknown as string[]));
      if (fixed === null) continue;
      // A rule may match the end of the sentence before; report only the part that changes.
      const lead = m[0].match(/^[.!?,]?\s*/)![0].length, cut = fixed.startsWith(m[0].slice(0, lead)) ? lead : 0;
      const wrong = m[0].slice(cut).trimEnd(), right = keepCase(wrong, fixed.slice(cut).trimEnd());
      if (right !== wrong) out.push({ wrong, right, why: rule.why, tag: rule.tag, index: index + cut });
    }
  }
  for (const m of text.matchAll(/\b(a|an) ([A-Za-z0-9][\w'-]*)/gi)) {
    const [whole, art, word] = m as unknown as [string, string, string];
    if (/^(is|and|or|are|has|was|were|will|if|in|to|gives|looks|costs|means)$/i.test(word)) continue; // "Option A is", "from A to B"
    const need = articleFor(word);
    if (need !== art.toLowerCase()) out.push({ wrong: whole, right: `${keepCase(art, need)} ${word}`, why: `Listen to the first sound, not the letter: "${need} ${word}".`, tag: "g-articles", index: m.index! });
  }
  // Keep one correction per place in the text.
  out.sort((a, b) => a.index - b.index || b.wrong.length - a.wrong.length);
  return out.filter((c, i) => i === 0 || c.index >= out[i - 1]!.index + out[i - 1]!.wrong.length);
}

/** The text with all corrections applied. */
export function applyCorrections(text: string, list: Correction[]): string {
  let out = "", at = 0;
  for (const c of [...list].sort((a, b) => a.index - b.index)) {
    if (c.index < at) continue;
    out += text.slice(at, c.index) + c.right;
    at = c.index + c.wrong.length;
  }
  return out + text.slice(at);
}
