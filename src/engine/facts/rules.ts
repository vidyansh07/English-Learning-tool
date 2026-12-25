/** What can go wrong in each My Story answer. Every rule comes from something a B1 learner really typed. */
import type { Slot } from "@/content/schema";
import { articleFor } from "@/engine/grammar-check";
import { capitals, fromIng, gerund, groupOf, isBase, money, oneOf, pluralThings, sayWithS, singleThing, thing, third, toBase, withArticles } from "./shapes";

export interface Hint {
  text: string;
  /** One tap puts this in the field. */
  fix?: string;
  /** Nothing wrong, only an idea. */
  soft?: boolean;
  /** The fix keeps the meaning, so scripts use it before the learner taps. */
  safe?: boolean;
}
/** The answer breaks its sentence, and only the learner can say what they mean. */
export const stop = (text: string, fix?: string): Hint => ({ text, fix });
/** The answer breaks its sentence, and the repair is certain. */
export const safe = (text: string, fix: string): Hint => ({ text, fix, safe: true });

/* ---------- Words people type because the question starts that way ---------- */
const OWN = (nouns: string) => `(?:my|our|the|their) (?:best |main |biggest |last |first |big )?(?:${nouns}) (?:is|are|was|were)(?: called| that)?`;
const lead = (...x: string[]) => new RegExp(`^(?:${x.join("|")}):? `, "i");
export const LEAD_IN: Partial<Record<Slot, RegExp>> = {
  name: lead("(?:hi|hello),? (?:i'?m|i am|my name is)", "i'?m", "i am", "my (?:good )?name is", "myself", "this is", "call me"),
  client: lead("hi", "hello", "dear", OWN("client|client's name|name")),
  business: lead(OWN("business|company|name|brand|business name|company name"), "it'?s called", "it is called", "we are", "we're"),
  city: lead("i live in", "i'm in", "i am in", "we(?:'re| are)? (?:based )?in", "based in", "in", "from", "at"),
  role: lead("i'?m", "i am", OWN("role|job"), "i work as", "i"),
  service: lead("(?:we|i) (?:can |also )?(?:build|make|offer|do|sell|provide|create|develop|design|give)", "(?:build|make|offer|sell|provide|create|develop)", "(?:building|making|offering|selling|providing|creating|developing)", OWN("service|services|product|products|offer|work")),
  audience: lead("(?:we|i) (?:help|serve|work with|work for|build for)", "help", "helping", "for", "to help", OWN("clients|customers|client|customer|audience")),
  problem: lead("they (?:struggle with|suffer from|face)", "(?:clients|customers) struggle with", "struggling with", OWN("problem|problems|issue|challenge|pain")),
  project: lead("(?:we|i) (?:have )?(?:built|made|created|developed|launched|designed|did)", "built", "made", "created", OWN("project|product|work")),
  solution: lead("it", "this", "which", "that", "(?:the|our) (?:ai |new )?(?:agent|app|tool|system|bot|chatbot|assistant|website|receptionist|software)", "to"),
  result: lead(OWN("result|results|outcome|best result"), "the result", "we got", "they got", "he got", "she got", "got", "getting"),
  stack: lead("(?:we|i) (?:have )?used", "using", "by using", "use", "used", "with", OWN("stack|tools|tech stack")),
  price: lead("it (?:is|costs?|was)", "it's", "costs?", OWN("price|fee|cost|rate|charge|charges|fees"), "(?:we|i) (?:charge|take)", "price"),
  vision: lead("in (?:the next )?(?:\\d+|five|ten) years?,? (?:(?:we|i) )?(?:want to|will|would like to)", "in (?:the next )?(?:\\d+|five|ten) years?,?", "(?:we|i) (?:want to|will|would like to|hope to|plan to|wish to|dream to)", "(?:my|our) (?:vision|goal|dream|aim) is(?: to)?", "want to", "will", "to"),
};

/* ---------- Whole sentences in place of a thing ---------- */
const PRONOUN = "they|we|i|he|she|it|you|nobody|no one", GROUPS = "clients|customers|owners|clinics|businesses|companies|patients|shops|teams", ONE_OF = "client|customer|owner|clinic|business|company|patient|shop|team";
/** "customers", "busy owners", "the clinic": surely the start of a sentence when a verb follows. */
const SUBJECT = `${PRONOUN}|people|(?:the |our |my |their |most |many )?(?:business |clinic |shop |small |busy |local |new |old )?(?:${GROUPS})|(?:the|a|one|our|my|their) (?:\\w+ )?(?:${ONE_OF})`;
/** Also "clinic got…", where the learner left out "the". Only safe with verbs that cannot be nouns. */
const WHO = `${SUBJECT}|(?:\\w+ )?(?:${ONE_OF})`;
const SENTENCE = new RegExp(`^(?:${SUBJECT}) (?:(?:are|is) (\\w+ing)|(can't|cannot|can not)|(don't|do not|doesn't|does not) (\\w+)|(are|is|have|has|\\w+))(?: (.*))?$`, "i");
const GOT = new RegExp(`^(?:${WHO}) (?:got|get|gets|had|has|have|gained|received|won|earned|made) (.+)$`, "i");
const SAVED = new RegExp(`^(?:(?:${WHO}) )?(?:saved?|saves) (?:(?:him|her|them|us|me|you|the \\w+) )?(.+)$`, "i");
const FELT = new RegExp(`^(?:${WHO}) (?:is|are|was|were|can|could|now|started?|love[ds]?|like[ds]?|feel|felt|don't|didn't|grew|grows?|\\w+ed)\\b`, "i");
const ONLY_WHO = new RegExp(`^(?:${WHO})$`, "i");
const CHANGED = /^(?:(.+?) )?(increased?|improved?|grew|grow|rose|went up|(?:is|are|was|were) up|boosted|decreased?|reduced?|dropped|fell|went down|(?:is|are|was|were) down|cut)(?: (.*?))??(?: (?:by )?(\d+ ?%|\d+ percent|by half)(.*))?$/i;
const DOUBLED = new RegExp(`^(?:(?:${WHO}) )?(?:doubled? (?:their |the |our |his |her |its )?(.+?)|(.+?) doubled)( in .*)?$`, "i");
const bare = (v: string) => v.replace(/^(their|the|our|my|his|her|its) /i, "");

/* ---------- One set of rules for each answer ---------- */
type Rule = (v: string, first: string) => Hint | null;
const TOOLS = /\b(react|next\.?js|node|supabase|postgres\w*|mongodb|langchain|n8n|zapier|make\.com|pinecone|vector|rag|llms?|gpt[-\w.]*|openai|claude|groq|api|apis|aws|docker|webhooks?|tailwind|vercel|firebase|typescript|python)\b/i;
const NUMBER = /\d|\b(two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|thirty|fifty|hundred|thousand|half|double|twice|zero|no missed)\b/i;
const THE_JOBS = /^(founder|owner|ceo|cto|coo|director|managing director|creative director|vice president|president|head of|founder (?:and|&) \w+|ceo (?:and|&) \w+)\b/i;
const FIELD = /^(real estate|healthcare|health care|education|e-?commerce|hospitality|retail|construction|NDIS|aged care|fitness|beauty|finance|insurance)$/i;
const ADJECTIVE = /^(?:very |so |really |always )*(easy|simple|fast|quick|free|cheap|affordable|available|ready|safe|smart|reliable|good|great|useful|helpful|friendly|better|open|live|online)\b/i;
const NO_ARTICLE = "Use the plural here: more than one, and no \"a\" or \"an\".", A_THING = "Write what changed as a thing.", NOT_SENTENCE = "Write a thing, not a sentence. For example: ";

const properName = (what: string): Rule => (v) => {
  if (v.split(" ").length > 5) return stop(`Only the ${what} here, please.`);
  const c = capitals(v);
  return c !== v ? safe("Names start with a capital letter.", c) : null;
};
const plural: Rule = (v) => { const p = pluralThings(v); return p !== v ? safe("You mean more than one, so the word ends in -s.", p) : null; };

export const RULES: Partial<Record<Slot, Rule>> = {
  name: properName("name"),
  client: properName("first name"),
  city: (v, first) => (/^(online|remote|remotely|anywhere|everywhere|worldwide|home|my home)$/i.test(v) ? stop("Write a place on the map, such as your city or \"Australia\".") : properName("city")(v, first)),

  role: (v, first) => {
    if (/^(run|own|start|started|having|have|running|owning|building|doing|making|managing|helping|working|manage|build|make|do|help|work)$/.test(first) && !/ (manager|director|owner|lead)$/i.test(v)) return stop("Write your job, not what you do: the founder, a web designer.", /^(run|own|start|started|having|have|running|owning)$/.test(first) ? "the owner" : undefined);
    if (/^(a|an|the|one|your|my|his|her|in|on|responsible|self-?employed|retired|head|part)$/.test(first) || /^self employed/i.test(v)) return null;
    const the = THE_JOBS.test(v), job = v.replace(/^[A-Z][a-z]+/, (w) => w.toLowerCase());
    return safe(the ? `A business usually has one ${job.replace(/ (of|and|&) .*$/, "")}, so say "the".` : "A job needs \"a\" or \"an\" in front.", the ? `the ${job}` : oneOf(v));
  },

  service: (v, first) => {
    if (/^(we|i|it|they|you|helping|help|solve|solving|teach|teaching|manage|managing|automate|automating|improve|improving|increase|increasing|grow|growing|connect|consult)$/.test(first)) return stop(`${NOT_SENTENCE}websites and AI assistants.`);
    return /^(a|an|one|any|every|each)$/.test(first) ? safe(NO_ARTICLE, groupOf(v)) : plural(v, first);
  },

  audience: (v, first) => {
    if (/^(everyone|everybody|anyone|anybody|all|any one|every one)( who needs it)?$/i.test(v)) return stop("Name one group. A client listens when you name them.", "businesses of every size");
    const any = v.match(/^(?:everyone|everybody|anyone|anybody) who (\S+)(.*)$/i);
    if (any) { const w = any[1]!.toLowerCase(); return safe("Name the group as a plural: people who…", `people who ${{ is: "are", has: "have", was: "were" }[w] ?? toBase(w) ?? w}${any[2]}`); }
    if (FIELD.test(v)) return stop("Write the people or the companies, not the field.", `${v} ${/^(ndis|aged care|healthcare|health care)$/i.test(v) ? "providers" : "businesses"}`);
    if (/^(who|that|which)$/.test(first)) return safe("Start with the people: people who…", `people who ${v.replace(/^\S+ /, "")}`);
    if (/^(get|getting|grow|growing|increase|save|find|improve|manage|make|automate)$/.test(first)) return stop("Write who they are, not what they want. For example: small clinics.");
    return /^(a|an|one|any|every|each)$/.test(first) ? safe(NO_ARTICLE, groupOf(v)) : plural(v, first);
  },

  problem: (v, first) => {
    const text = `${NOT_SENTENCE}missed calls, slow replies.`, who = v.match(SENTENCE), ending = "After \"struggle with\", the verb ends in -ing.";
    if (who && !/^(who|that|which|with|in|of|and|or|for|to|from|on|at)$/i.test(who[5] ?? "")) {
      const [, ing, cant, dont, notVerb, verb, rest = ""] = who, w = (notVerb ?? verb)?.toLowerCase() ?? "", base = isBase(w) ? w : toBase(w);
      const act = ing ?? (cant ? "not being able to" : base && base !== "be" ? `${dont ? "not " : ""}${gerund(base)}` : undefined);
      // "customer reviews" is a thing, "customers complain" is a sentence.
      if (ing || cant || dont || base || /^(are|is|have|has)$/.test(w)) return stop(text, act && rest ? `${act.toLowerCase()} ${rest}` : undefined);
    }
    const their = v.match(/^(?:their|the) (\w+) (is|are) (.+)$/i);
    if (their) return stop(text, `${their[2] === "are" ? "" : `${articleFor(their[1]!)} `}${their[1]} that ${their[2]} ${their[3]}`);
    if (/^(can't|cannot|don't|doesn't|won't|do|does|are|is)$/.test(first)) return stop(text, /^(don't|doesn't) have /i.test(v) ? v.replace(/^\S+ have /i, "not having ") : /^(can't|cannot) /i.test(v) ? v.replace(/^\S+ /, "not being able to ") : undefined);
    if (first === "to" && isBase(v.split(" ")[1] ?? "")) return safe(ending, v.replace(/^to (\w+)/i, (_, w: string) => gerund(w.toLowerCase())));
    if (/^(get|find|manage|handle|keep|make|grow|reach|hire|convert|explain|understand|attract|generate|organise|respond|create|build|sell|pay|lose)$/.test(first)) return safe(ending, v.replace(/^\w+/, gerund(first)));
    return plural(v, first);
  },

  price: (v) => {
    const m = money(v.replace(/^(?:starting|starts?|starting price|begins?)(?: (?:from|at|with))? /i, "from "));
    if (m !== v) return safe("Write it like this: $ first, then a comma for thousands.", m);
    if (/^free\b/i.test(v)) return stop("After \"it costs\", say \"nothing\", or give the price after the free part.", v.replace(/^free/i, "nothing"));
    return /\d|\b(hundred|thousand|nothing|less than|the price of)\b/i.test(v) ? null : stop("Say the amount. A clear price builds trust. For example: from $1,200.");
  },

  project: (v, first) => {
    const t = thing(v);
    if (/^(helping|making|building|creating|doing|solving|managing|running|working|giving|getting|it|they|he|she|help|automate|automated)$/.test(first) && t.kind !== "one") return stop("Name the thing you built. For example: an AI booking assistant.");
    if (first === "the") return safe("Your listener hears about it for the first time, so use \"a\" or \"an\".", thing(v.slice(4)).kind === "many" ? singleThing(v.slice(4)) : oneOf(v.slice(4)));
    if (t.determined || t.kind === "mass" || /^(our|two|three|four|five|some|\d+)$/.test(first)) return null;
    if (t.kind === "many") return stop("Choose one project here, with \"a\" or \"an\" in front.", singleThing(v));
    // "Bookly" and "Brightloop Desk" are product names. They need no article.
    if (t.kind === "unknown" && t.core.split(" ").every((w) => /^[A-Z]/.test(w)) && !/^[A-Z]{2,4}$/.test(t.core.split(" ")[0]!)) return null;
    return safe("One project needs \"a\" or \"an\" in front.", oneOf(v));
  },

  solution: (v) => {
    const words = v.split(" "), text = "After \"it\", the verb ends in -s: it answers, it saves, it sends.";
    const at = Math.max(0, words.findIndex((x) => !/^(also|now|then|always|never|only|just|even|\w+ly)$/i.test(x) || /^(reply|apply|rely)$/i.test(x))), w = words[at]!.toLowerCase();
    if (/^(is|has|does|can|could|will|would|might|may|should|must|was|had|isn't|doesn't|can't|won't)$/.test(w)) return null;
    const people = v.match(/^(clients|customers|people|users|patients|owners|you|clinics) (?:can|could|will) (.+)$/i);
    if (people) return stop("The sentence starts with \"it\", so say what it does for them.", `lets ${people[1]!.toLowerCase()} ${people[2]}`);
    if (ADJECTIVE.test(v)) { const t = thing(v); return safe("\"It\" needs a verb here: is.", `is ${t.kind === "one" ? oneOf(v) : v}`); }
    const not = w === "not" && words[at + 1] && (toBase(words[at + 1]!) ?? (isBase(words[at + 1]!) ? words[at + 1] : undefined));
    if (not) return safe("After \"it\", say \"does not\" and the simple verb.", ["does not", not, ...words.slice(at + 2)].join(" "));
    const base = isBase(w) ? w : fromIng(w) ?? toBase(w), right = w === "are" ? "is" : base && third(base) !== w ? third(base) : null;
    if (right) return safe(text, sayWithS(v, at, right));
    if (!/[^s]s$/.test(w)) return stop(text);
    const rest = sayWithS(v, at, words[at]!);
    return rest !== v ? safe("Both verbs need -s after \"it\".", rest) : null;
  },

  result: (v, first) => {
    const got = v.match(GOT), change = v.match(CHANGED), twice = v.match(DOUBLED), saves = v.match(SAVED);
    if (got) return safe("Write only what changed. \"The result was\" is already there.", got[1]!);
    if (/^(increase|decrease|rise|drop|reduction|improvement|boost) (in|of)\b/i.test(v)) return safe("One thing needs \"a\" or \"an\" in front.", oneOf(v));
    if (change && !/ (that|which|who) /i.test(v)) {
      const [, before = "", verb = "", after = "", by, end = ""] = change, what = bare(after || before), up = /^(incr|impr|gr|rose|went up|boost)|up$/i.test(verb), size = up ? "more" : /s$/.test(what) ? "fewer" : "less";
      if (by && (!what || ONLY_WHO.test(before) && !after)) return safe(A_THING, up ? `${by === "by half" ? "50%" : by} growth${end}` : `a ${by === "by half" ? "50%" : by} drop${end}`);
      if (by) return safe("Write what changed as a thing, with the number first.", by === "by half" ? `half the ${what}${end}` : `${by} ${size} ${what}${end}`);
      if (what && !ONLY_WHO.test(what) && !/^(a|an|in|of)\b/i.test(what) && (after || !/^(increase|improve|grow|decrease|reduce|cut)$/i.test(verb))) return safe(A_THING, `${size} ${what}`);
    }
    if (twice && !/^double the | that /i.test(v)) return safe(A_THING, `double the ${bare(twice[1] ?? twice[2]!)}${twice[3] ?? ""}`);
    if (saves) return safe(A_THING, `saving ${saves[1]}`);
    if (/^(very |really |so )?(good|great|nice|excellent|amazing|awesome|perfect|best|happy)$/i.test(v)) return stop("Say what changed, with a number. For example: 31 extra bookings in the first month.");
    if (FELT.test(v)) return stop(`${NOT_SENTENCE}31 extra bookings in the first month.`);
    if (isBase(first) && !/^(book|call|answer|order|post|visit|review|lead|double|support|return|rank)$/.test(first)) return safe("After \"the result was\", the verb ends in -ing.", v.replace(/^\w+/, gerund(first)));
    return plural(v, first);
  },

  stack: (v, first) => {
    if (/^(we|i|it|they|you)$/.test(first)) return stop("Write a list of things. For example: a chat model, their calendar and a dashboard.");
    const a = withArticles(v);
    return a !== v ? safe("One thing needs \"a\" or \"an\" in front.", a) : null;
  },

  vision: (v, first) => {
    const top = v.replace(/\b(no\.? ?1|#1)(?!\w)/i, "number one");
    if (isBase(first) || first === "not" || first === "never") {
      const best = top.replace(/\b(be|become) (market leader\b|(?:number one|best|biggest|largest|leading|top|first|most)(?= (?!in\b|for\b|at\b|on\b|of\b|and\b)))/i, "$1 the $2");
      if (best !== v) return safe("There is only one, so say \"the\".", best);
      const be = v.match(/^((?:be|become|build|create|make|run|open|have|own) )(.+)$/i), t = be && thing(be[2]!);
      return be && t && !t.determined && (t.kind === "one" || /^(millionaire|leader|expert|name)$/.test(t.head)) ? safe("One thing needs \"a\" or \"an\" in front.", `${be[1]}${oneOf(be[2]!)}`) : null;
    }
    const base = fromIng(first) ?? toBase(first);
    if (base) return safe("After \"want to\", use the simple verb: make, help, build.", v.replace(/^\S+/, base));
    if (/^(the )?(number one|no\.? ?1|#1|best|biggest|largest|leading|top|market leader)(?!\w)/i.test(v)) return safe("Start with a verb: become.", `become ${top}`);
    if (/^(\d[\d,]*|more|many|hundreds|thousands)$/.test(first)) return stop("Start with a verb, for example reach.", `reach ${v}`);
    if (/^(success|growth|money|freedom|happiness|peace|respect)$/.test(first)) return stop("Start with a verb: make, help, build.", `have ${v}`);
    const t = thing(v);
    return t.kind === "one" || t.determined ? stop("Start with a verb: make, help, build.", `build ${t.determined ? v : oneOf(v)}`) : null;
  },
};

/** Ideas that make a good answer better. They never hold a script back. */
export function ideaFor(slot: Slot, v: string): Hint | null {
  const idea = (text: string): Hint => ({ text, soft: true });
  if (slot === "result" && !NUMBER.test(v)) return idea("Add a real number. \"31 extra bookings\" is stronger than \"more bookings\".");
  const tool = slot === "stack" && v.match(TOOLS);
  if (tool) return idea(`Will a client know "${tool[0]}"? Say what it does: a chat model, a database, their calendar.`);
  if (slot === "price" && /₹|\brs\b|\binr\b|rupee|lakh|crore/i.test(v)) return idea("Australian clients think in dollars. They may not know rupees, lakh or crore.");
  if (slot === "service" && /^((digital |social media |web |app )?(marketing|seo|consulting|development|design|advertising|branding|training))$/i.test(v)) return idea("\"We build\" sounds best with a thing. For example: marketing systems, websites, AI assistants.");
  return v.split(" ").length > 14 ? idea("This is long to say in one breath. Try it with fewer than 12 words.") : null;
}
