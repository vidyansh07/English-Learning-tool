/** Small word tools for My Story answers: which nouns take a plural, which verbs take -s, how a price is written. */
import { articleFor } from "@/engine/grammar-check";
import { BY_BASE, BY_ING, gerund, third, TO_BASE } from "@/engine/verbs";

export const tidy = (v: string) => v.replace(/[’‘]/g, "'").replace(/\s+/g, " ").replace(/ ?,(?=[a-z])/gi, ", ").trim().replace(/^["“](.*)["”]$/, "$1").replace(/[.,;:!\s]+$/, "");

/* ---------- Nouns ---------- */
/** Things you can count that learners write without "a" and without "-s". Other nouns are left alone. */
const COUNT = new Set(("agent app application bot chatbot website site webpage tool system assistant dashboard page workflow platform product funnel campaign video reel ad advert logo brand strategy plan report course receptionist integration plugin template program service package shop store game portal form survey calculator solution machine model robot crm "
  + "business company startup agency clinic owner founder client customer user patient participant member lead call booking enquiry inquiry appointment order sale review message email reply answer reminder notification quote post visitor follower visit project team employee worker restaurant cafe gym salon school hotel dentist doctor lawyer accountant builder tradie plumber electrician coach consultant freelancer creator provider practice studio broker retailer trader parent student teacher person child entrepreneur professional organisation organization charity seller marketer manager farmer bakery driver buyer landlord nurse carer businessman "
  + "mistake problem delay document invoice payment task spreadsheet database calendar process developer designer feature event question complaint cancellation idea").split(" "));
const ODD: Record<string, string> = { person: "people", child: "children", businessman: "businessmen" };
const SINGULAR = new Map([...COUNT].map((n) => [pluralOf(n), n]));
/** No plural and no "a": "booking software", "digital marketing". */
const MASS = /(software|automation|marketing|content|branding|seo|training|research|design|development|management|support|advertising|equipment|technology|copywriting|data|infrastructure)$/i;
const MASS_PAIR = /\b(?:customer|client|after[- ]sales?|self) service$|\b(?:appointment|online|phone|manual|client|table) booking$/i;
function pluralOf(n: string): string { const w = n.toLowerCase(), odd = ODD[w]; return odd ?? (/(s|sh|ch|x|z)$/.test(w) ? `${n}es` : /[^aeiou]y$/.test(w) ? `${n.slice(0, -1)}ies` : `${n}s`); }

const JOIN = /(\s*,\s*(?:and\s+|or\s+)?|\s+(?:and|or)\s+|\s*[&+]\s*)/i;
const STOPS = /\s(?:for|that|to|with|in|of|on|from|which|who|where|at|by|using|without|after|before|during|like|because|per|when|while|so|if|as|every|each|this|last|next|a|an|the|their|is|are|online|instantly|automatically)\s|\s(?:online|instantly|automatically)$/i;
const DETERMINER = /^(a|an|the|one|1|my|your|our|their|his|her|its|this|that|every|each|no|any|another)\b/i;

export interface Thing { /** The words up to the main noun. */ core: string; /** The main noun, small letters. */ head: string; rest: string; determined: boolean; kind: "one" | "many" | "mass" | "unknown" }
export function thing(part: string): Thing {
  const cut = part.search(STOPS), core = cut < 0 ? part : part.slice(0, cut), head = core.split(" ").at(-1)!.toLowerCase().replace(/[^a-z-]/g, "");
  const kind = MASS_PAIR.test(core) || MASS.test(head) ? "mass" : COUNT.has(head) ? "one" : SINGULAR.has(head) ? "many" : "unknown";
  return { core, head, rest: cut < 0 ? "" : part.slice(cut), determined: DETERMINER.test(core), kind };
}
/** Change every item of a list like "website, app and AI agent for clinics". */
const eachThing = (v: string, f: (t: Thing) => string) => v.split(JOIN).map((x, i) => (i % 2 || !x ? x : f(thing(x)))).join("");
const inPlural = (t: Thing) => t.core.slice(0, t.core.length - t.head.length) + pluralOf(t.core.slice(t.core.length - t.head.length));
/** "AI agent for clinics" → "AI agents for clinics". Words that already have a, the or a plural stay. */
export const pluralThings = (v: string) => eachThing(v, (t) => (t.kind === "one" && !t.determined ? inPlural(t) : t.core) + t.rest);
/** "a small clinic" or "every clinic" → "small clinics" */
export const groupOf = (v: string) => pluralThings(v.replace(/^(a|an|one|the|any|every|each) /i, ""));
/** "chat model and calendar" → "a chat model and a calendar". "Google Calendar" is a name and stays. */
export const withArticles = (v: string) => eachThing(v, (t) => (t.kind === "one" && !t.determined && !/^(email|message)$/.test(t.head) && !/ [A-Z][a-z]\S*$/.test(t.core) ? oneOf(t.core) : t.core) + t.rest);
const TITLE = /^[A-Z][a-z]+$/;
export const oneOf = (v: string) => { const x = v.replace(/^\S+/, (w) => (TITLE.test(w) && !KNOWN[w.toLowerCase()] ? w.toLowerCase() : w)); return `${articleFor(x.split(" ")[0]!)} ${x}`; };
/** "websites for clinics" → "a website for clinics" */
export function singleThing(v: string): string { const t = thing(v), one = SINGULAR.get(t.head)!; return oneOf(t.core.slice(0, t.core.length - t.head.length) + one) + t.rest; }

/* ---------- Plurals and small words inside an answer ---------- */
const MANY = "more|many|extra|fewer|few|several|lots of|a lot of|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|hundred|thousand|(?<![\\d.,$])(?!1\\b)\\d[\\d,]*(?![\\d,]*[.%])";
const ONES = [...COUNT].sort((a, b) => b.length - a.length).join("|"), KINDOF = "more|extra|new|qualified|happy|small|big|paying|good|local|loyal|phone|online|missed|repeat|busy|different|old|young|medium|other";
const AFTER = "(?=$|,| (?:for|that|to|with|in|of|on|from|who|at|by|per|every|each|this|last|a|and|or|within|after|before|when|than)\\b)";
const PEOPLE = "clinic|client|customer|owner|shop|restaurant|gym|cafe|provider|participant|company|salon|school|doctor|patient|team|builder|coach|dentist|agency|startup|student|entrepreneur|freelancer|creator|hotel|tradie|trader|seller|retailer|lawyer|accountant|plumber|electrician|farmer|parent|organisation";
/** "31 more booking" and "many client", but not "one extra client". */
const MANY_ONE = new RegExp(`(?<!\\b(?:one|an?|1|another|every|each) )\\b(${MANY})((?: (?:${KINDOF}))*) (${ONES})${AFTER}`, "gi");
/** "sends reminder", "answers call", "replies to message": the thing after the verb needs the plural too. */
const DOES_ONE = new RegExp(`\\b((?:send|give|answer|book|take|collect|get|bring|write|create|track|capture|miss|lose|find|win)(?:s|es|ing)?|(?:repl(?:y|ies|ying)|respond(?:s|ing)?) to)((?: (?:new|missed|phone|instant|quick))*) (reminder|message|answer|report|reply|email|notification|invoice|quote|appointment|call|lead|enquiry|question|review|client|customer|payment)${AFTER}`, "gi");
const FOR_ONE = new RegExp(`\\b(for|with|from)((?: (?:${KINDOF}|dental|ndis|real estate|medical|beauty))*) (${PEOPLE})${AFTER}`, "gi");
/** "to shop" and "to coach" can be verbs, so here only the words that cannot. */
const TO_ONE = new RegExp(`\\bto (client|customer|patient|student|participant)${AFTER}`, "gi");
const LESS = new RegExp(`\\bless((?: (?:${KINDOF}|low|bad))*) (${[...SINGULAR.keys()].join("|")})\\b`, "gi");
const plus = (_: string, a: string, b: string, n: string) => `${a}${b} ${pluralOf(n)}`;
/** `single`: "a website for clinic" is about one client, so it becomes "for a clinic". */
export const countPlurals = (v: string, single = false) => v.replace(MANY_ONE, plus).replace(DOES_ONE, plus)
  .replace(FOR_ONE, (m, a: string, b: string, n: string) => (single ? `${a} ${oneOf(`${b} ${n}`.trim())}` : plus(m, a, b, n)))
  .replace(TO_ONE, (_, n: string) => `to ${pluralOf(n)}`);
/** Small words that B1 learners drop or mix up: "in first week", "in second", "reply customers", "to owner", "less bookings". */
export const smallWords = (v: string) => v.replace(/\bin (first|last|next) /gi, "in the $1 ").replace(/\bin (second|minute|hour)$/i, "in $1s")
  .replace(/\b(repl(?:y|ies|ied|ying)) (?=(?:all|every|the|their|your|new|clients?|customers?|patients?|messages?|enquiries|them)\b)/gi, "$1 to ")
  .replace(/\bto owner\b(?! \w)/gi, "to the owner").replace(LESS, "fewer$1 $2").replace(/\b(have|open|build|run|start|launch|create) own\b/gi, "$1 our own");

/* ---------- Names and short forms ---------- */
const KNOWN: Record<string, string> = Object.fromEntries("AI SEO NDIS CRM API APIs GST CEO CTO UX UI WhatsApp Instagram Facebook Google LinkedIn YouTube TikTok ChatGPT OpenAI Shopify WordPress Melbourne Sydney Brisbane Perth Adelaide Canberra Hobart Darwin Geelong Australia Australian India Indian Delhi Mumbai Bangalore Pune English Hindi".split(" ").map((w) => [w.toLowerCase(), w]));
const KNOWN_RE = new RegExp(`(?<![\\w.@/-])(${Object.keys(KNOWN).join("|")})(?![\\w@/-]|\\.\\w)`, "gi");
export const spellNames = (v: string) => v.replace(KNOWN_RE, (w) => KNOWN[w.toLowerCase()]!).replace(/\bnew zealand\b/gi, "New Zealand");
const LITTLE = /^(and|of|the|de|van|al|in|near|all|over|across|to|from|greater|inner|outer|suburbs?|west|east|north|south)$/;
export const capitals = (v: string) => v.replace(/(^|[\s-])([a-z])([\w']*)/g, (m, sp: string, a: string, b: string) => (/^(vic|nsw|qld|tas|act|cbd)$/.test(a + b) ? `${sp}${(a + b).toUpperCase()}` : LITTLE.test(a + b) && v.includes(" ") ? m : `${sp}${a.toUpperCase()}${b}`));

/* ---------- Verbs ---------- */
const EXTRA = "handle collect track remind qualify capture organise organize generate sort sync monitor detect recommend suggest translate summarise summarize process fill route forward transfer greet guide let allow enable prevent boost analyse analyze calculate produce provide notify alert store search integrate optimise turn chat message text email solve simplify confirm scan extract draft rank target attract reach double gather assist serve earn cover bring expand scale dominate empower educate inspire transform replace manage hire own be waste struggle suffer face fail hate worry retire travel".split(" ");
export const isBase = (w: string) => BY_BASE.has(w) || EXTRA.includes(w);
const ING = new Map(EXTRA.map((b) => [gerund(b), b])), S = new Map(EXTRA.map((b) => [third(b), b])), PAST = new Map(EXTRA.map((b) => [/e$/.test(b) ? `${b}d` : /[^aeiou]y$/.test(b) ? `${b.slice(0, -1)}ied` : `${b}ed`, b]));
export const fromIng = (w: string) => BY_ING.get(w)?.base ?? ING.get(w);
/** Any -s or past form back to the base: "answered" → "answer". */
export const toBase = (w: string) => (isBase(w) ? undefined : TO_BASE.get(w) ?? S.get(w) ?? PAST.get(w));
export { gerund, third };

/** Second verbs that cannot be read as a noun here. */
const PLAIN = "save|send|give|make|take|keep|tell|ask|remind|reply|bring|find|pick|collect|handle|reduce|increase|improve|remove|show|follow|sell|write|create|update|get|put|qualify|capture|convert|generate|notify|respond|confirm|book|track|manage|build|sort|organise|provide|solve";
/** "pick up the call and book" → "picks up the call and books". After "helps" or "to confirm" the second verb has no -s. */
export function sayWithS(v: string, at: number, verb: string): string {
  const words = v.split(" ");
  words[at] = verb;
  const out = words.join(" ");
  if (/^(lets?|helps?|makes?|allows?|enables?|is|can|will)$/.test(verb)) return out;
  return out.replace(new RegExp(`( and |, )(${PLAIN})(?=\\s|$)`, "gi"), (m, a: string, b: string, i: number, all: string) => {
    const before = all.slice(0, i), infinitive = /\b(help|let|can|will)\b/.test(before) || [...before.matchAll(/\bto (\w+)/g)].some((x) => isBase(x[1]!));
    return infinitive ? m : `${a}${third(b.toLowerCase())}`;
  });
}

/* ---------- Money ---------- */
const commas = (n: string) => { const [whole, cents] = n.replace(/,/g, "").split("."); return whole!.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (cents ? `.${cents}` : ""); };
const N = "(\\d[\\d,]*(?:\\.\\d+)?)";
const both = (word: string) => (_: string, a: string, n: string) => `${a}${word}$${commas(n)}`;
/** Only what is surely money: "5000 dollar in sales" → "$5,000 in sales". */
export const dollars = (v: string) => v.replace(new RegExp(`(?:\\baud|\\bau?\\$|\\$)\\s?${N}`, "gi"), (_, n: string) => `$${commas(n)}`)
  .replace(new RegExp(`(?<![$\\d.,])${N}\\s?(?:\\$|aud\\b|dollars?\\b|bucks\\b)`, "gi"), (_, n: string) => `$${commas(n)}`)
  .replace(/(\$[\d,.]+)\s+(?:aud|dollars?)\b/gi, "$1");
/** "1200 dollar/month" → "$1,200 a month". Amounts in other currencies stay as they are. */
export function money(v: string): string {
  if (/₹|\brs\b|\brupees?\b|\binr\b|lakh|crore|€|£|\busd\b|us\$/i.test(v)) return v;
  return dollars(v.replace(new RegExp(`${N}\\s?k\\b`, "gi"), (_, n: string) => String(Number(n.replace(/,/g, "")) * 1000)))
    .replace(new RegExp(`^((?:from|about|around|only|just|between|up to|under) )?${N}(?!\\s?(?:%|percent|hours?|days?|weeks?|months?|years?|sessions?|calls?|(?:australian )?dollars?)\\b)(?![\\d,.%])`, "i"), (_, a: string | undefined, n: string) => `${a ?? ""}$${commas(n)}`)
    .replace(new RegExp(`(\\$[\\d,.]+) ?(?:-|–|to) ?\\$?${N}`, "gi"), both(" to "))
    .replace(new RegExp(`(\\bbetween \\$[\\d,.]+) (?:to|and) \\$?${N}`, "gi"), both(" and "))
    .replace(new RegExp(`(\\$[\\d,.]+.*\\b(?:and|then|plus) )${N}(?= (?:a|per|each|every|monthly|weekly)\\b)`, "i"), both(""))
    .replace(/ ?\+ ?gst\b/i, " plus GST").replace(/ ?\/ ?(?:mo|mth|month)\b|,? monthly$/gi, " a month").replace(/ ?\/ ?(?:wk|week)\b|,? weekly$/gi, " a week")
    .replace(/ ?\/ ?(?:yr|year)\b|,? yearly$/gi, " a year").replace(/ ?\/ ?(?:hr|hour)\b/gi, " an hour").replace(/\b(a|one|each) (month|week|year)s$/i, "$1 $2");
}
