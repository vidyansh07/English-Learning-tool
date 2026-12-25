/**
 * More patterns for the offline check. Every rule here is tested against the whole library of
 * correct sentences (tests/content/exercises.test.ts), so add one only if that test stays clean.
 */
import { BY_BASE, BY_ING, BY_PP, gerund, third, TO_BASE, VERBS } from "./verbs";

export interface MoreRule { re: RegExp; fix: string | ((...m: string[]) => string | null); why: string; tag: string; /** Skip when this matches the text just before. */ notAfter?: RegExp }
const any = (l: Iterable<string>) => [...new Set(l)].sort((a, b) => b.length - a.length).join("|");
const BASES = any(BY_BASE.keys()), PPS = any([...BY_PP.keys()].filter((p) => !["been", "had", "got", "done"].includes(p))), INGS = any(BY_ING.keys());
const NOT_BASE = any(TO_BASE.keys());
const DAY = "Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday", MONTH = "January|February|March|April|May|June|July|August|September|October|November|December";
const END = "(?=\\s*(?:[.,!?;:]|$)|\\s+(?:and|but|so|because|for|to|from|about|with|when|before|after|today|yesterday|tomorrow|last|this|next|that|on|in|at|by|if)\\b)";
const NP = "(?:(?:the|my|your|our|his|her|their|a|an) )?[a-z]+";
const NUM = "two|three|four|five|six|seven|eight|nine|ten|twelve|\\d+";
const PLACE = "Melbourne|Sydney|Brisbane|Perth|Adelaide|Hobart|Darwin|Canberra|Australia|New Zealand|India|Mumbai|Delhi";
const APP = "Instagram|LinkedIn|Facebook|YouTube|WhatsApp|TikTok|Google";
const JOBS = "developer|designer|engineer|lawyer|doctor|nurse|teacher|accountant|consultant|founder|marketer|manager|freelancer|builder|electrician|plumber|support worker|copywriter";
const an = (w: string) => (/^[aeiou]/i.test(w) ? "an" : "a");
const r = (s: string, f = "gi") => new RegExp(s, f);

const hasHave = (s: string) => (/^(he|she)$/i.test(s) ? "has" : "have");
/** "I am having" → "had", "I am using" → "been using": verbs for owning, knowing and wanting have no -ing here. */
const STATE = new Map([["having", "had"], ["knowing", "known"], ["wanting", "wanted"], ["needing", "needed"], ["owning", "owned"], ["liking", "liked"], ["believing", "believed"], ["loving", "loved"]]);
const upToNow = (v: string) => STATE.get(v.toLowerCase()) ?? `been ${v}`;
/** Verbs whose past looks the same cannot be judged from one word: cost, cut, put, set, read. */
const CLEAR = VERBS.filter((v) => v.past !== v.base && v.base !== "be");
/** "Last week I think we…" can be fine: thoughts are often in the present. */
const CLEAR_BASES = any(CLEAR.map((v) => v.base).filter((b) => !["think", "know", "mean", "want", "need", "understand", "like", "love", "agree", "promise"].includes(b)));
const PAST = (b: string) => BY_BASE.get(b.toLowerCase())!.past;
const COUNT = "dollar|week|month|day|hour|minute|year|client|customer|call|patient|page|post|video|lead|website|app|booking|step|thing|problem|question|reason|clinic|project|business|employee|worker|participant|feature|product|email|message|agent|meeting|order|mistake|shop|sale";
const plural = (n: string) => (/s$/.test(n) ? `${n}es` : /[^aeiou]y$/.test(n) ? `${n.slice(0, -1)}ies` : `${n}s`);
const PERSON = "client|customer|owner|manager|boss|patient|receptionist", OBJECT = "website|app|agent|chatbot|project|clinic|machine|system";
const AGO = `yesterday|last (?:week|month|year|night|${DAY})|(?:${NUM}) (?:days|weeks|months|years) (?:ago|back)`;

export const MORE: MoreRule[] = [
  /* The commonest slips in rough speech-to-text, where there is no punctuation to help. */
  { re: r(`\\b(I|we|they|you|he|she|it|clients?|customers?|people) not (${BASES})\\b`), fix: (_, s, v) => `${s} ${/^(he|she|it|client|customer)$/i.test(s!) ? "doesn't" : "don't"} ${v}`, why: "To say no, use don't or doesn't before the verb: he doesn't answer.", tag: "g-tenses", notAfter: /\b(do|does|did|if|why|would|should|could|can|will|or)\s$/i },
  { re: r(`\\b(${AGO})((?: [a-z']+){0,2}?) (I|we|he|she|they) (${CLEAR_BASES})\\b`), fix: (_, t, m, s, v) => (/\b(will|would|did|do|does|and|when|if|that|so|because|but|which|who)\b/i.test(m!) ? null : `${t}${m} ${s} ${PAST(v!)}`), why: "The time is finished, so use the past: yesterday I went.", tag: "g-tenses" },
  { re: r(`\\b(I|we|he|she|they) (go|come|make|send|get|give|meet|take|tell|speak|show|see|buy|start|launch|finish|call|talk|visit|ask)((?: [a-z']+){1,5}?) (yesterday|last (?:week|month|year|night)|(?:${NUM}) (?:days|weeks|months|years) ago)\\b`), fix: (_, s, v, m, t) => (/\b(and|but|so|that|which|who|if|when|because|what|how)\b/i.test(m!) ? null : `${s} ${PAST(v!)}${m} ${t}`), why: "The time is finished, so use the past: I went there yesterday.", tag: "g-tenses", notAfter: /\b(did|do|does|didn't|to|can|could|will|would|should|let|help|when|before|after)\s$/i },
  { re: r(`\\b(he|she) (${any([...CLEAR.map((v) => v.base).filter((b) => !["be", "have", "do"].includes(b)), "sound", "look", "seem"])})\\b(?! (?:of|or)\\b)`), fix: (_, s, v) => `${s} ${third(v!.toLowerCase())}`, why: "With he, she and it, add -s: he likes, it picks up.", tag: "g-agreement", notAfter: /\b(does|did|do|will|would|can|could|should|may|might|must|shall|let|lets|make|makes|made|making|help|helps|helped|helping|have|had|having|see|saw|watch|hear|heard|suggest|suggested|recommend|recommended|insist|ask|than|to|and|or|didn't|doesn't|don't|can't|won't|couldn't|wouldn't|shouldn't|that)\s$/i },
  // "It" is often an object ("send it fix it"), so it must clearly start a clause here.
  { re: r(`(^|[.!?] |\\b(?:and|but|so|because|then|now|how) )it (${any([...CLEAR.map((v) => v.base).filter((b) => !["be", "have", "do", "like"].includes(b)), "sound", "look", "seem"])})\\b(?! (?:of|or|me|us|them)\\b)`), fix: (_, p, v) => `${p}it ${third(v!.toLowerCase())}`, why: "With he, she and it, add -s: it picks up the phone.", tag: "g-agreement" },
  { re: r(`(?<![\\d,.$-])\\b(two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|thirty|fifty|hundred|\\d*[02-9]\\d*|1\\d+|many|several|few|both|these|those) (${COUNT})\\b(?=\\s*(?:[.,!?;:]|$)|\\s+(?:and|but|so|because|for|to|from|with|in|on|at|per|every|of|that|who|which|ago|last|this|is|are|was|were|now|then|he|she|it|we|they|I|you|when|if|more)\\b)`), fix: (_, q, n) => `${q} ${plural(n!)}`, why: "More than one takes -s: two weeks, 500 dollars.", tag: "g-nouns", notAfter: /\b(a|an|the|our|your|this|that|my|his|her|their|another|every|each|per|one|first|\$)\s?$/i },
  { re: r(`(^|\\b(?:and|but|so|because|when|if|then|now) )(${PERSON}|${OBJECT}) (is|was|has|had|will|can|wants|said|asked|got|gets|needs|loved|liked|told|called|came)\\b`), fix: (_, p, n, v) => `${p}the ${n} ${v}`, why: "One person or thing you both know needs \"the\": the client is happy.", tag: "g-articles" },
  { re: r(`\\b(for|to|with|from) (client|clinic|customer|website|shop|restaurant|gym|café|cafe)${END}(?! (?:to|and) \\2)`), fix: (_, p, n) => `${p} a ${n}`, why: "One countable thing needs a, an or the: for a clinic.", tag: "g-articles", notAfter: /\b(client|clinic|customer|shop)\s$/i },
  { re: r(`\\b(we|they|he|she) (${any(["getting", "making", "building", "using", "doing", "losing", "working", "running", "going", "planning", "selling", "growing", "paying", "missing", "waiting", "looking", "trying", "helping"])})\\b(?! to (?:${BASES}))`), fix: (_, s, v) => `${s} ${/^(he|she)$/i.test(s!) ? "is" : "are"} ${v}`, why: "The -ing form needs am, is or are: they are getting more calls.", tag: "g-tenses", notAfter: /\b(am|is|are|was|were|be|been|isn't|aren't|weren't|wasn't|not|of|about|with|without|for|from|by|like|mind|as)\s$/i },
  { re: r(`\\b(I|we|he|she|they|you) did (${any(CLEAR.map((v) => v.past))})\\b`), fix: (_, s, v) => `${s} ${v}`, why: "One past form is enough: we made.", tag: "g-tenses", notAfter: /\b(what|which|that|whatever|everything|thing|things|work|how|like|as|than)\s$/i },
  /* did / does / do + plain verb */
  { re: r(`\\b(did|does|do|didn't|doesn't|don't|did not|does not|do not)( (?:${NP}))? (${NOT_BASE})\\b`), fix: (m, aux, subj, v) => { const b = TO_BASE.get(v!.toLowerCase()); if (!b || (subj && /n't$/i.test(aux!) && /^ (it|this|that)$/i.test(subj)) || (subj && /^ (?:not|have|be|so|it|this|that|well|more|less|the|need|want|like|best)$/i.test(subj) && !/^ (it|this|that)$/i.test(subj))) return null; if (!subj && !/n't|not/i.test(aux!)) return null; if (subj && /^ (?:[a-z]+)$/i.test(subj) && !/^ (?:you|he|she|it|they|we|i|this|that|people|clients|customers)$/i.test(subj)) return null; return `${aux}${subj ?? ""} ${b}`; }, why: "After do, does and did, use the plain verb. The helper already carries the tense.", tag: "g-tenses" },
  /* agreement */
  { re: /\b(everybody|everyone|nobody|somebody|someone) (have|want|need|like|know|use|ask|think)\b/gi, fix: (_, p, v) => `${p} ${third(v!.toLowerCase())}`, why: "Everybody, everyone and nobody are singular: everybody has.", tag: "g-agreement" },
  { re: /\bpeople (is|was|has)\b/gi, fix: (_, v) => `people ${{ is: "are", was: "were", has: "have" }[v!.toLowerCase()]}`, why: "\"People\" is plural: people are.", tag: "g-agreement", notAfter: /(?:\d|\b(?:of|from|by|for|to|with|between|about|two|three|four|five|ten))\s$/i },
  { re: r(`\\bthere (is|was|has been|'s) (many|several|a few|some|${NUM}) ((?:[a-z]+ )?(?:clients|customers|options|problems|questions|issues|delays|ways|people|reasons|steps|bugs|things|bookings|posts|pages|leads|calls|ideas|mistakes|features|errors))\\b`), fix: (_, v, q, n) => `there ${{ is: "are", was: "were", "has been": "have been", "'s": "are" }[v!.toLowerCase()]} ${q} ${n}`, why: "With a plural thing, say \"there are\".", tag: "g-agreement" },
  { re: /\bthere are (a|an) (?!few|lot|number|couple|dozen|hundred|thousand|million|range|handful|variety|bunch|pair|good|great|small|large|huge|total|further)/gi, fix: (_, a) => `there is ${a}`, why: "With one thing, say \"there is\".", tag: "g-agreement" },
  { re: /\bone of (the|my|our|your|their) ((?:[a-z]+ )?[a-z]+s) are\b/gi, fix: (_, d, n) => `one of ${d} ${n} is`, why: "The subject is \"one\", so use \"is\".", tag: "g-agreement" },
  /* articles: fixed phrases */
  { re: /\bat moment\b/gi, fix: "at the moment", why: "The fixed phrase is \"at the moment\".", tag: "g-articles" },
  { re: /\bin hurry\b/gi, fix: "in a hurry", why: "The fixed phrase is \"in a hurry\".", tag: "g-articles" },
  { re: r(`\\bin meeting${END}`), fix: "in a meeting", why: "One countable thing needs \"a\": in a meeting.", tag: "g-articles" },
  { re: /\bon other hand\b/gi, fix: "on the other hand", why: "The fixed phrase is \"on the other hand\".", tag: "g-articles" },
  { re: /\bas (?:the )?result(?= ?,| we| the| more| of)/gi, fix: "as a result", why: "The fixed phrase is \"as a result\".", tag: "g-articles" },
  { re: /\bat same time\b/gi, fix: "at the same time", why: "\"Same\" takes \"the\".", tag: "g-articles" },
  { re: /\bat end of\b/gi, fix: "at the end of", why: "Say \"the end of\" something.", tag: "g-articles" },
  { re: /\b(have|has|had|got) same (problem|issue|question|idea|goal|price|result|name)\b/gi, fix: (_, v, n) => `${v} the same ${n}`, why: "\"Same\" takes \"the\".", tag: "g-articles" },
  { re: /\bon phone (with|when|now|all|for)\b/gi, fix: (_, w) => `on the phone ${w}`, why: "The fixed phrase is \"on the phone\".", tag: "g-articles" },
  { re: r(`\\bby (?:the|a) (email|phone|text)${END}`), fix: (_, n) => `by ${n}`, why: "No article after \"by\" for ways of contact: by email.", tag: "g-articles" },
  { re: r(`\\b(always|be|is|are|was|arrive|arrived|finish|finished|delivered|run|runs) on the time${END}`), fix: (_, v) => `${v} on time`, why: "The fixed phrase is \"on time\".", tag: "g-articles" },
  { re: r(`\\bin the (stock|person)${END}`), fix: (_, n) => `in ${n}`, why: "No article in this fixed phrase.", tag: "g-articles" },
  { re: r(`\\b(work|works|worked|working) from the home${END}`), fix: (_, v) => `${v} from home`, why: "The fixed phrase is \"from home\".", tag: "g-articles" },
  { re: r(`\\b(this|that|it|which|you|we|they|she|he) (is|was|are|were) (best|worst|first|same|cheapest|fastest|easiest|biggest|simplest|safest|quickest|most (?:important|popular|useful|effective)) (?=[a-z]+)`), fix: (m, s, v, a) => `${s} ${v} the ${a} `, why: "The best, the first, the only and the same all take \"the\".", tag: "g-articles" },
  { re: /\bwhat(?: is|'s) (name|price|cost|title|purpose|reason|status|address|difference|total|size) (of|for|between)\b/gi, fix: (_, n, p) => `what is the ${n} ${p}`, why: "\"The name of…\", \"the price of…\": this pattern takes \"the\".", tag: "g-articles" },
  { re: /\bper an? (month|week|day|year|hour|user|person|page|click)\b/gi, fix: (_, u) => `per ${u}`, why: "Say \"per month\" or \"a month\", not both.", tag: "g-articles" },
  { re: /(\$\d[\d,.]*) the (month|week|day|year|hour)\b/gi, fix: (_, n, u) => `${n} a ${u}`, why: "For a rate, use \"a\": $20 a month.", tag: "g-articles" },
  { re: /\b(once|twice|two times|three times|four times) in (?:a )?(week|month|day|year)\b/gi, fix: (_, n, u) => `${n} a ${u}`, why: "For how often, use \"a\": twice a week.", tag: "g-articles" },
  { re: r(`\\b(on|in|from|to|use|uses|using) the (${APP})${END}`), fix: (_, p, a) => `${p} ${a}`, why: "Names of platforms take no article: on Instagram.", tag: "g-articles" },
  { re: r(`\\b(in|from|to|around) the (${PLACE})${END}`, "g"), fix: (_, p, c) => `${p} ${c}`, why: "Cities and most countries take no article.", tag: "g-articles" },
  { re: /\b(in|to|from) (US|UK|UAE|Philippines|Netherlands)\b(?! \w+s?\b(?:market|dollars|clients))/g, fix: (_, p, c) => `${p} the ${c}`, why: "The US, the UK and the Philippines take \"the\".", tag: "g-articles" },
  { re: /\b(on|in) (App Store|Google Play Store|Play Store)\b/g, fix: (_, _p, s) => `on the ${s}`, why: "Say \"on the App Store\".", tag: "g-articles" },
  { re: /\ban? (good|great|bad|extra|new|useful|helpful|important|honest|quick|clear|steady|expert|free|more) (advice|information|feedback|equipment|software|traffic|news|research|progress)(?=\s*(?:[.,!?]|$|for\b|about\b|from\b|on\b|to\b|and\b|that\b|in\b|yesterday|today))/gi, fix: (_, a, n) => `some ${a} ${n}`, why: "You cannot count this word, so no \"a\" or \"an\".", tag: "g-articles" },
  { re: /\ban? ((?:new |good |small |happy |many )?(?:clients|customers|businesses|people|users|bookings|leads|companies|results))\b(?! (?:meeting|list|page|story|base|service|first|team|-))/gi, fix: (_, n) => n!, why: "\"A\" is for one thing. Use the plural alone.", tag: "g-articles" },
  { re: r(`\\ba ((?:${NUM}) (?:new|more|different|good) [a-z]+s)\\b`), fix: (_, n) => n!, why: "A number replaces \"a\".", tag: "g-articles" },
  { re: r(`\\b(brother|sister|partner|friend|wife|husband|father|mother|cousin) is (${JOBS})${END}`), fix: (_, p, j) => `${p} is ${an(j!)} ${j}`, why: "A job needs \"a\" or \"an\".", tag: "g-articles" },
  { re: r(`\\b(work|works|worked|working) as ((?:graphic |web |software |senior |junior |freelance |project |marketing )?(?:${JOBS}))${END}`), fix: (_, w, j) => `${w} as ${an(j!)} ${j}`, why: "A job needs \"a\" or \"an\".", tag: "g-articles" },
  { re: /\b(have|had|book|do|schedule|arrange) (quick|short|brief) (chat|call|meeting|demo|look|break)\b/gi, fix: (_, v, a, n) => `${v} a ${a} ${n}`, why: "One countable thing needs \"a\".", tag: "g-articles" },
  { re: /\bgive me call\b/gi, fix: "give me a call", why: "The phrase is \"give me a call\".", tag: "g-articles" },
  /* connecting */
  { re: r(`\\bif (I|you|we|they|he|she|it|the [a-z]+) will (not )?(${BASES})\\b`), fix: (_, s, n, v) => { const one = /^(he|she|it)$/i.test(s!) || (/^the /i.test(s!) && !/s$/.test(s!)); if (n) return `if ${s} ${one ? "doesn't" : "don't"} ${v}`; return v === "be" ? `if ${s} ${one ? "is" : s!.toLowerCase() === "i" ? "am" : "are"}` : `if ${s} ${one ? third(v!) : v}`; }, why: "After \"if\", use the present, not \"will\": if you sign today, we will start.", tag: "g-connecting" },
  { re: r(`(^|[.!?] )when (I|you|we|they|he|she|it|the [a-z]+) will (${BASES})\\b(?=[^?]*,)`), fix: (_, p, s, v) => { const one = /^(he|she|it)$/i.test(s!) || (/^the /i.test(s!) && !/s$/.test(s!)); return `${p}When ${s} ${v === "be" ? (one ? "is" : "are") : one ? third(v!) : v}`; }, why: "After \"when\", use the present for the future: when you sign, we will start.", tag: "g-connecting" },
  { re: /\bif I would be you\b/gi, fix: "if I were you", why: "The fixed phrase is \"if I were you\".", tag: "g-connecting" },
  { re: /\bunless (you|we|they|I) don't\b/gi, fix: (_, s) => `unless ${s}`, why: "\"Unless\" already means \"if not\".", tag: "g-connecting" },
  { re: /\b(lower|higher|better|cheaper|bigger|smaller|faster|slower|stronger|easier|older|newer|longer|shorter|worse) from (theirs|ours|yours|mine|his|hers|before|last|our|your|their|the other)\b/gi, fix: (_, a, b) => `${a} than ${b}`, why: "Compare with \"than\".", tag: "g-connecting" },
  { re: /\bmore (bad|good)\b(?! (?:news|reviews|ideas|leads|clients|advice|things|reasons|people|work|weeks|days))/gi, fix: (_, a) => (a!.toLowerCase() === "bad" ? "worse" : "better"), why: "Good, better. Bad, worse.", tag: "g-connecting" },
  { re: /, means (?=you|your|we|our|they|there|the|it|no|less|more)/gi, fix: ", which means ", why: "Join the result with \"which means\".", tag: "g-connecting" },
  { re: /\b(because of|despite) ([^.!?,]{3,60}), (?:so|but) /gi, fix: (_, a, m) => `${a} ${m}, `, why: "One linking word is enough.", tag: "g-connecting" },
  /* Indian English that may confuse Australians */
  { re: /\b(will|to|please|can|kindly) revert\b(?! (?:back|to the|it to|back to the|the changes|the site|to an))( (?:on|to) (?:this|my|the|your) (?:email|mail|message))?/gi, fix: (_, a, rest) => `${a} reply${rest ? rest.replace(/^ on/, " to") : ""}`, why: "In Australia \"revert\" means \"go back to how it was\". Say \"reply\".", tag: "g-indian-english" },
  { re: /\bintimate (me|us|you|them|the client)\b/gi, fix: (_, p) => `tell ${p}`, why: "Say \"tell\" or \"let me know\". In Australia \"intimate\" means \"very close\".", tag: "g-indian-english" },
  { re: /\bcousin (?:brother|sister)\b/gi, fix: "cousin", why: "In Australia \"cousin\" is enough.", tag: "g-indian-english" },
  { re: /\bpassed out (from|in) (?=\d{4}|college|university|engineering|school|[a-z]+ (?:college|university))/gi, fix: (_, p) => `graduated ${p} `, why: "In Australia \"passed out\" means \"fainted\". Say \"graduated\".", tag: "g-indian-english" },
  { re: /\bhave (a|one|some|any|few) doubts? (about|on|regarding|in)\b/gi, fix: (_, q, p) => (q!.toLowerCase() === "a" || q!.toLowerCase() === "one" ? `have a question about` : `have ${q} questions about`), why: "\"I have a doubt\" sounds as if you do not trust something. Say \"I have a question\".", tag: "g-indian-english" },
  { re: /\bclear my doubts?\b/gi, fix: (m) => (/s$/i.test(m!) ? "answer my questions" : "answer my question"), why: "Say \"answer my question\".", tag: "g-indian-english" },
  { re: /\b(today|tomorrow|now|tonight) itself\b/gi, fix: (_, d) => d!, why: "In Australia \"today\" is enough.", tag: "g-indian-english" },
  /* prepositions */
  { re: /\bcontact(ed|ing|s)? to\b/gi, fix: (_, e) => `contact${e ?? ""}`, why: "\"Contact\" needs no \"to\".", tag: "g-prepositions" },
  { re: /\bmention(ed|ing|s)? about\b/gi, fix: (_, e) => `mention${e ?? ""}`, why: "\"Mention\" needs no \"about\".", tag: "g-prepositions" },
  { re: /\bcall(ed)? to (me|you|him|them|us)\b/gi, fix: (_, e, p) => `call${e ?? ""} ${p}`, why: "Call someone, without \"to\".", tag: "g-prepositions" },
  { re: /\bjoin(ed)? with (the|our|your|a) (meeting|call|team|event|webinar)\b/gi, fix: (_, e, d, n) => `join${e ?? ""} ${d} ${n}`, why: "Join something, without \"with\".", tag: "g-prepositions" },
  { re: /\bwait(ing|ed)? (your|the|his|her|their) (reply|answer|response|email|call|approval|feedback|files|payment)\b/gi, fix: (_, e, d, n) => `wait${e ?? ""} for ${d} ${n}`, why: "You wait FOR something.", tag: "g-prepositions" },
  { re: /\breason of (this|the|that|my|our|your|low|high)\b/gi, fix: (_, d) => `reason for ${d}`, why: "A reason FOR something.", tag: "g-prepositions" },
  { re: /\b(impact|effect) to (our|the|your|their|my|sales|clients)\b/gi, fix: (_, n, d) => `${n} on ${d}`, why: "An impact ON something.", tag: "g-prepositions" },
  { re: /\bresponsible of\b/gi, fix: "responsible for", why: "Responsible FOR something.", tag: "g-prepositions" },
  { re: r(`\\bcapable to (${BASES})\\b`), fix: (_, v) => `capable of ${gerund(v!)}`, why: "Capable OF doing something.", tag: "g-prepositions" },
  { re: /\binterested (?:for|about) (?=a|the|your|our|this|it)/gi, fix: "interested in ", why: "Interested IN something.", tag: "g-prepositions" },
  { re: /\bangry on (?=me|him|her|us|them|you)/gi, fix: "angry with ", why: "Angry WITH a person.", tag: "g-prepositions" },
  { re: /\bspend(s|ing)? (too much|a lot of|less|more|so much) (time|money) in\b/gi, fix: (_, e, q, n) => `spend${e ?? ""} ${q} ${n} on`, why: "Spend time or money ON something.", tag: "g-prepositions" },
  { re: /\bon (\d{1,2}(?::\d\d)? ?(?:am|pm|o'clock))\b/gi, fix: (_, t) => `at ${t}`, why: "Use \"at\" with a clock time.", tag: "g-prepositions" },
  { re: r(`\\bon (next|last|this) (${DAY})\\b`), fix: (_, a, d) => `${a} ${d}`, why: "No \"on\" before next, last or this.", tag: "g-prepositions" },
  { re: r(`\\bat (${MONTH})\\b(?! \\d)`, "g"), fix: (_, m) => `in ${m}`, why: "Use \"in\" with months.", tag: "g-prepositions", notAfter: /\blook(?:s|ed|ing)?\s$/i },
  /* tenses */
  { re: /\b(am|is|are)( not)? (needing|wanting|understanding|knowing|belonging|preferring|believing)\b/gi, fix: (_, be, n, v) => { const b = { needing: "need", wanting: "want", understanding: "understand", knowing: "know", belonging: "belong", preferring: "prefer", believing: "believe" }[v!.toLowerCase()]!; const one = be!.toLowerCase() === "is"; return n ? `${one ? "doesn't" : "don't"} ${b}` : one ? third(b) : b; }, why: "Verbs for wanting and knowing stay simple: we need, she wants.", tag: "g-tenses" },
  { re: r(`\\b(I|you|we|they|he|she|it|[A-Z][a-z]+)( have| has|'ve) (${PPS})\\b((?:(?!since|until|before|by|from|in the)[^.!?,]){0,45}?) (yesterday|last (?:week|month|year|night|weekend|(?:${DAY}))|(?:${NUM}|a|an) (?:days?|weeks?|months?|years?|hours?|minutes?) ago|in 20\\d\\d)\\b`, "g"), fix: (_, s, _h, p, mid, t) => { const v = BY_PP.get(p!.toLowerCase()); return v ? `${s} ${v.past}${mid} ${t}` : null; }, why: "With a finished time such as \"yesterday\" or \"in 2023\", use the simple past.", tag: "g-tenses" },
  { re: r(`\\bhow long (are|is) (you|they|we|he|she|it) (${INGS})\\b`), fix: (_, be, s, v) => `how long ${be!.toLowerCase() === "is" ? "has" : "have"} ${s} been ${v}`, why: "For time up to now: how long have you been waiting?", tag: "g-tenses" },
  { re: r(`\\b(I|we|you|they|he|she) (?:am|are|is) (${INGS})\\b((?: [a-z']+){0,6}?) (?:since|from) ((?:the )?(?:last )?(?:${NUM}|many|several|a few) (?:years?|months?|weeks?|days?))\\b`), fix: (_, s, v, m, t) => `${s} ${hasHave(s!)} ${upToNow(v!)}${m} for ${t}`, why: "For time up to now, use \"have\" and \"for\": we have had it for three years.", tag: "g-tenses" },
  { re: r(`\\b(I|we|you|they|he|she) (?:am|are|is) (${INGS})\\b((?: [a-z']+){0,6}?) since (?=(?:19|20)\\d\\d|last |${MONTH}|${DAY}|the (?:start|beginning)|childhood|school|college)`), fix: (_, s, v, m) => `${s} ${hasHave(s!)} ${upToNow(v!)}${m} since `, why: "With \"since\", use \"have\": we have been using it since May, I have had it since 2020.", tag: "g-tenses" },
  { re: /\b(I|we|you|they) know (each other|him|her|them|you|[A-Z][a-z]+) (since|for (?:two|three|four|five|six|ten|many|\d+) (?:years|months))/g, fix: (_, s, o, t) => `${s} have known ${o} ${t}`, why: "For time up to now: we have known them for ten years.", tag: "g-tenses" },
  { re: r(`\\b(we|they|you) going to (?=${BASES})`), fix: (_, s) => `${s}'re going to `, why: "\"Going to\" needs am, is or are.", tag: "g-tenses", notAfter: /\b(?:are|were|is|not|aren't|weren't)\s$/i },
  { re: /\b(I|we|you|they|he|she) will going to\b/gi, fix: (_, s) => `${s}${{ i: "'m", he: "'s", she: "'s" }[s!.toLowerCase()] ?? "'re"} going to`, why: "Use \"will\" or \"going to\", not both.", tag: "g-tenses" },
  /* verb patterns */
  { re: /\bsuggest(ed|s)? (?:me|us|him|her|them) (a|an|some|the|any)\b/gi, fix: (_, e, a) => `suggest${e ?? ""} ${a}`, why: "Suggest something, or suggest it TO someone. Not \"suggest me\".", tag: "g-verb-patterns" },
  { re: /\bsaid (me|him|her|us|them)\b/gi, fix: (_, p) => `told ${p}`, why: "You tell a person. You say words.", tag: "g-verb-patterns" },
  { re: r(`\\b(let|lets|make|makes|made) (me|you|us|them|him|her|people|clients|customers|staff|users|visitors) to (${BASES})\\b`), fix: (_, a, p, v) => `${a} ${p} ${v}`, why: "After \"let\" and \"make\", no \"to\": it lets staff swap shifts.", tag: "g-verb-patterns" },
  { re: r(`\\bwant(s|ed)? that (you|we|they|he|she) (${BASES}|${any(VERBS.map((v) => v.s))})\\b`), fix: (_, e, p, v) => `want${e ?? ""} ${{ we: "us", they: "them", he: "him", she: "her" }[p!.toLowerCase()] ?? "you"} to ${TO_BASE.get(v!.toLowerCase()) ?? v}`, why: "Want someone TO do something.", tag: "g-verb-patterns" },
  { re: r(`\\blook(s|ed)? forward to (${any([...BY_BASE.keys()].filter((b) => !["work", "call", "visit", "support", "help", "launch", "start", "change", "test", "answer", "review", "update"].includes(b)))})\\b`), fix: (_, e, v) => `look${e ?? ""} forward to ${gerund(v!)}`, why: "After \"look forward to\", use -ing.", tag: "g-verb-patterns" },
  { re: r(`\\b(could|can|would|will) you (please )?to (${BASES})\\b`), fix: (_, a, p, v) => `${a} you ${p ?? ""}${v}`, why: "After can, could and would, no \"to\".", tag: "g-questions" },
  { re: r(`\\b(can|could) you please to (${BASES})\\b`), fix: (_, a, v) => `${a} you please ${v}`, why: "After \"can you please\", no \"to\".", tag: "g-questions" },
  { re: r(`\\bmind to (${BASES})\\b`), fix: (_, v) => `mind ${gerund(v!)}`, why: "After \"would you mind\", use -ing.", tag: "g-questions" },
  { re: /\bdo you would\b/gi, fix: "would you", why: "One helper verb is enough: \"Would you like…?\"", tag: "g-questions" },
  /* questions */
  { re: /(^|[.!?] )how (much|long) it (costs|takes)(?=[^.!]*\?|$)/gi, fix: (_, p, q, v) => `${p}how ${q} does it ${v!.toLowerCase() === "costs" ? "cost" : "take"}`, why: "A question needs \"does\" before the subject.", tag: "g-questions" },
  { re: /(^|[.!?] )(what|why|how|when) (you|they) (need|want|mean|think|do|offer|charge|start)(?=\s*\?)/gi, fix: (_, p, w, s, v) => `${p}${w} do ${s} ${v}`, why: "A question needs \"do\": What do you need?", tag: "g-questions" },
  { re: /(^|[.!?] )(where|how|who|when) (you|they|we) are(?=[^.!]*\?)/gi, fix: (_, p, w, s) => `${p}${w} are ${s}`, why: "In a question, put \"are\" before the subject.", tag: "g-questions" },
  { re: /\b(you|we|they|I|she|he)\b([^.!?]{4,60}?),? isn't it(?=\s*\?)/gi, fix: (_, s, m) => `${s}${m}, right`, why: "\"Isn't it?\" only fits when the sentence starts with \"it\". \"Right?\" always works.", tag: "g-questions" },
  /* word order */
  { re: /\b(like|love|appreciate|enjoy)(d|s)? very much ((?:this|that|your|our|the|their|his|her) (?:[a-z]+ ?){1,3})(?=[.!?,]|$)/gi, fix: (_, v, e, o) => `${v}${e ?? ""} ${o!.trim()} very much`, why: "Put the thing right after the verb, then \"very much\".", tag: "g-word-order" },
  { re: /\bspeak(s)? (very well|well|good|fluently) (English|Hindi)\b/gi, fix: (_, e, a, l) => `speak${e ?? ""} ${l} ${a === "good" ? "well" : a}`, why: "Verb, then the language, then how well.", tag: "g-word-order" },
  { re: /\b(send|offer|check|provide|include|use|need|make|post|write|call|forget|answer|ask)(s)? (always|often|also|rarely|usually|never|sometimes) (?=a|an|the|your|our|their|to|us|them|my)/gi, fix: (_, v, e, a) => `${a} ${v}${e ?? ""} `, why: "Always, often, also and never go before the main verb.", tag: "g-word-order" },
  { re: /\b(tell me|know|understand|explain|ask|show me|wonder|remember) (what|where|when|who|how much) (is|are) ((?:the|your|our|their|his|her|this|that|my) (?:[a-z]+ ?){1,2})(?=\s*(?:[.?!]|$))/gi, fix: (_, a, w, v, n) => `${a} ${w} ${n!.trim()} ${v}`, why: "Inside another sentence, the question word is followed by normal word order.", tag: "g-word-order" },
  { re: /\b(explain|know|understand|tell me|show me|see) how does (it|this|that) (work|help|look|save)\b/gi, fix: (_, a, s, v) => `${a} how ${s} ${v}s`, why: "Inside another sentence, no \"does\": explain how it works.", tag: "g-word-order" },
  { re: /\btoo much (expensive|complicated|difficult|slow|long|big|small|busy|late|hard|easy|cheap|short)\b/gi, fix: (_, a) => `too ${a}`, why: "\"Too much\" goes with things. With an adjective, say \"too\".", tag: "g-word-order" },
  { re: /\bnot enough (big|good|fast|clear|strong|long|large|cheap|easy|simple|bright|loud|quick)\b(?! [a-z]+s\b)/gi, fix: (_, a) => `not ${a} enough`, why: "\"Enough\" goes after an adjective: big enough.", tag: "g-word-order" },
  { re: /\benough of (time|money|information|space|staff|leads|people|clients|traffic|data)\b/gi, fix: (_, n) => `enough ${n}`, why: "\"Enough\" goes straight before the thing.", tag: "g-word-order" },
  { re: /\bmany (text|information|work|time|traffic|money|feedback|content|software|advice|equipment|research)\b(?! (?:messages|tools|hours|zones|sources|updates|editors|programs|companies|systems|projects|orders|packages|points|files|boxes|blocks|lines|ideas|providers|days))/gi, fix: (_, n) => `much ${n}`, why: "Use \"much\" with things you cannot count.", tag: "g-nouns" },
  /* nouns */
  { re: r(`\\ba (${NUM}) (page|day|week|month|year|minute|hour|step|person)s (website|brochure|plan|trial|document|report|video|project|contract|course|call|meeting|process|program|pilot|break|delay|guide)\\b`), fix: (_, n, u, t) => `a ${n}-${u} ${t}`, why: "Before another noun, the unit is singular: a five-page website.", tag: "g-nouns" },
  { re: /\bcustomers (service|support|care|feedback|base)\b/gi, fix: (_, n) => `customer ${n}`, why: "The first noun stays singular: customer service.", tag: "g-nouns" },
  { re: /\b(my|our|your|his|her) (boss|manager|brother|sister|friend|wife|husband|father|mother) (name|business|company|office|budget|car|phone|shop|website|idea)\b/gi, fix: (_, d, p, n) => `${d} ${p}'s ${n}`, why: "Show who owns it with 's.", tag: "g-nouns" },
];
