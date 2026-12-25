/**
 * Decks for Swipe Sort. The hand-written lists hold only items with one certain answer;
 * words such as "experience", "deposit" or "FAQ" are left out on purpose because both sides can be argued.
 */
import type { AussiePhrase, Skill, TrendWord } from "@/content/schema";
import { articleFor } from "@/engine/grammar-check";
import { shuffle, type Rng } from "@/engine/random";
import { capital } from "@/engine/text";

export type DeckId = "article" | "count" | "safe" | "fresh" | "money";
export type Side = "left" | "right";
export interface SortCard {
  id: string;
  /** Big text on the card. For a / an the gap is drawn before it. */
  text: string;
  /** Small text under it. */
  sub?: string;
  side: Side;
  /** The full right answer, shown after a miss, e.g. "an hourly rate". */
  answer: string;
  why: string;
  /** Goes to the mistakes notebook when missed. */
  mistake?: { wrong: string; right: string; tag: string };
  saveId?: string;
}
export interface Deck { id: DeckId; title: string; sample: string; question: string; left: string; right: string; /** Short names for tight places. */ leftShort: string; rightShort: string; skill: Skill; level: number }
export const DECKS: Deck[] = [
  { id: "article", title: "a or an", sample: "an hour, a useful tool", question: "a or an?", left: "a", right: "an", leftShort: "a", rightShort: "an", skill: "articles", level: 2 },
  { id: "count", title: "Countable or not", sample: "two tools, some software", question: "Can you count it?", left: "Count it", right: "No plural", leftShort: "one, two, three", rightShort: "some", skill: "grammar", level: 2 },
  { id: "safe", title: "Client-safe or casual", sample: "touch base, stoked", question: "Would you say it to a new client?", left: "Not with clients", right: "Client-safe", leftShort: "casual", rightShort: "safe", skill: "words", level: 3 },
  { id: "fresh", title: "Tired or fresh", sample: "game-changer?", question: "Is the internet sick of it?", left: "Tired", right: "Fresh", leftShort: "tired", rightShort: "fresh", skill: "words", level: 3 },
  { id: "money", title: "Revenue in or cost out", sample: "a paid invoice, a hosting bill", question: "Money in or money out?", left: "Cost out", right: "Revenue in", leftShort: "out", rightShort: "in", skill: "money", level: 2 },
];

/** Word or phrase, then how its first sound works. The answer itself comes from articleFor(). */
export const ARTICLE_ITEMS: [string, string][] = [
  ["hourly rate", "The h is silent. Say \"our-ly\"."],
  ["hour-long call", "The h is silent. Say \"our\"."],
  ["honest review", "The h is silent. Say \"on-est\"."],
  ["invoice", "It starts with the vowel sound \"in\"."],
  ["app", "It starts with the vowel sound \"a\"."],
  ["online store", "It starts with the vowel sound \"on\"."],
  ["estimate", "It starts with the vowel sound \"es\"."],
  ["update", "Here u sounds like \"up\", a vowel sound."],
  ["upgrade", "Here u sounds like \"up\", a vowel sound."],
  ["unpaid invoice", "Here u sounds like \"un\", a vowel sound."],
  ["unhappy customer", "Here u sounds like \"un\", a vowel sound."],
  ["agent", "It starts with the vowel sound \"ay\"."],
  ["audit", "It starts with the vowel sound \"aw\"."],
  ["idea", "It starts with the vowel sound \"eye\"."],
  ["offer", "It starts with the vowel sound \"off\"."],
  ["email", "It starts with the vowel sound \"ee\"."],
  ["Instagram post", "It starts with the vowel sound \"in\"."],
  ["easy fix", "Look at the next word, not at \"fix\". \"Easy\" starts with a vowel sound."],
  ["old website", "The next word decides. \"Old\" starts with a vowel sound."],
  ["SEO report", "Say the letters: \"ess-ee-oh\". It starts with the sound \"e\"."],
  ["NDIS plan", "Say the letters: \"en-dee-eye-ess\". It starts with the sound \"e\"."],
  ["API key", "Say the letters: \"ay-pee-eye\"."],
  ["AI agent", "Say the letters: \"ay-eye\"."],
  ["MBA", "Say the letters: \"em-bee-ay\". It starts with the sound \"e\"."],
  ["MVP", "Say the letters: \"em-vee-pee\". It starts with the sound \"e\"."],
  ["HR manager", "Say the letters: \"aitch-are\". It starts with the sound \"ay\"."],
  ["SMS reminder", "Say the letters: \"ess-em-ess\". It starts with the sound \"e\"."],
  ["LLM", "Say the letters: \"el-el-em\". It starts with the sound \"e\"."],
  ["ROI target", "Say the letters: \"are-oh-eye\". It starts with the sound \"ah\"."],
  ["IT company", "Say the letters: \"eye-tee\"."],
  ["8-week plan", "Say \"eight\": a vowel sound."],
  ["11 am call", "Say \"eleven\": a vowel sound."],
  ["18-month contract", "Say \"eighteen\": a vowel sound."],
  ["80% deposit", "Say \"eighty\": a vowel sound."],
  ["website", "It starts with a w sound."],
  ["quote", "It starts with a \"kw\" sound."],
  ["proposal", "It starts with a p sound."],
  ["chatbot", "It starts with a \"ch\" sound."],
  ["landing page", "It starts with an l sound."],
  ["dashboard", "It starts with a d sound."],
  ["better offer", "The next word decides. \"Better\" starts with a b sound."],
  ["headline", "You can hear this h."],
  ["holiday sale", "You can hear this h."],
  ["half-day workshop", "You can hear this h."],
  ["high price", "You can hear this h."],
  ["useful tool", "It starts with a y sound: \"yoos-ful\"."],
  ["user", "It starts with a y sound: \"yoo-zer\"."],
  ["user-friendly app", "It starts with a y sound: \"yoo-zer\"."],
  ["unique offer", "It starts with a y sound: \"yoo-neek\"."],
  ["unit price", "It starts with a y sound: \"yoo-nit\"."],
  ["usual price", "It starts with a y sound: \"yoo-zhual\"."],
  ["European client", "It starts with a y sound: \"your-o-pee-an\"."],
  ["one-page site", "\"One\" starts with a w sound: \"wun\"."],
  ["one-off payment", "\"One\" starts with a w sound: \"wun\"."],
  ["once-a-year sale", "\"Once\" starts with a w sound: \"wuns\"."],
  ["UX designer", "Say the letters: \"you-ex\". That is a y sound."],
  ["URL", "Say the letters: \"you-are-el\". That is a y sound."],
  ["US client", "Say the letters: \"you-ess\". That is a y sound."],
  ["CRM", "Say the letters: \"see-are-em\"."],
  ["PDF", "Say the letters: \"pee-dee-eff\"."],
  ["QR code", "Say the letters: \"kew-are\"."],
  ["B2B client", "Say \"bee-to-bee\"."],
  ["KPI", "Say the letters: \"kay-pee-eye\"."],
  ["SaaS product", "People say \"sass\", one word with an s sound."],
  ["$100 discount", "Say \"one hundred\": a w sound."],
  ["12-month plan", "Say \"twelve\": a t sound."],
];

const COUNT: [one: string, many: string][] = [
  ["client", "three clients"], ["invoice", "two invoices"], ["meeting", "four meetings"], ["website", "two websites"], ["campaign", "three campaigns"], ["email", "ten emails"], ["quote", "two quotes"], ["report", "five reports"], ["chatbot", "two chatbots"], ["goal", "three goals"],
  ["deadline", "two deadlines"], ["idea", "a few ideas"], ["suggestion", "two suggestions"], ["fact", "three facts"], ["device", "six devices"], ["message", "twenty messages"], ["task", "five tasks"], ["contract", "two contracts"], ["customer", "forty customers"], ["question", "three questions"],
  ["app", "two apps"], ["booking", "nine bookings"], ["refund", "two refunds"], ["tool", "three tools"], ["laptop", "two laptops"], ["mistake", "one or two mistakes"],
];
const NO_COUNT: [word: string, say: string, wrong: string][] = [
  ["advice", "some advice", "advices"], ["information", "some information", "informations"], ["feedback", "some feedback", "feedbacks"], ["software", "a piece of software", "a software"], ["hardware", "some hardware", "hardwares"], ["equipment", "some equipment", "equipments"], ["furniture", "some furniture", "furnitures"], ["traffic", "more traffic", "traffics"], ["money", "some money", "a money"], ["research", "some research", "researches"],
  ["progress", "good progress", "a good progress"], ["homework", "some homework", "homeworks"], ["paperwork", "some paperwork", "paperworks"], ["marketing", "good marketing", "a good marketing"], ["advertising", "some advertising", "an advertising"], ["publicity", "good publicity", "a good publicity"], ["merchandise", "some merchandise", "merchandises"], ["machinery", "some machinery", "machineries"], ["electricity", "some electricity", "electricities"], ["evidence", "some evidence", "evidences"],
  ["jargon", "too much jargon", "too many jargons"], ["spam", "a lot of spam", "a spam"], ["cash", "some cash", "a cash"], ["news", "some good news", "a good news"], ["luggage", "some luggage", "luggages"], ["stationery", "some stationery", "stationeries"],
];

/** From your side, as the owner of a small business. Each reason is a line you can say. */
const REVENUE: [string, string][] = [
  ["A clinic pays your monthly support fee", "Say: \"Support plans bring in $900 a month.\""], ["A client pays you for a finished website", "Say: \"The project brought in six thousand dollars.\""], ["People buy tickets to your paid workshop", "Say: \"The workshop made $1,200 in ticket sales.\""], ["App users pay you a subscription", "Say: \"Subscriptions are our steadiest revenue.\""], ["A gym pays you a setup fee for a chatbot", "Say: \"We charge a one-off setup fee.\""],
  ["You sell an online course", "Say: \"The course sells about ten copies a week.\""], ["A company pays a licence to use your software", "Say: \"They license our software for $400 a month.\""], ["A partner pays you commission for a sale", "Say: \"We earn ten per cent on every referral.\""], ["A client buys an extra landing page from you", "Say: \"That upsell added $750.\""], ["You bill a client for five hours of advice", "Say: \"We billed five hours of consulting.\""],
  ["A shop renews its yearly plan with you", "Say: \"They renewed for another year.\""], ["A café pays you to run its ads", "Say: \"We earn a monthly management fee.\""], ["A brand pays you for a sponsored reel", "Say: \"The sponsored reel earned $500.\""], ["A customer buys your template pack", "Say: \"Templates bring in a little every week.\""], ["A provider pays you for staff training", "Say: \"We sold two training days in June.\""],
];
const COSTS: [string, string][] = [
  ["The monthly hosting bill", "Say: \"Hosting costs us forty dollars a month.\""], ["Ads you buy to find new clients", "Say: \"We spend about $600 a month on our own ads.\""], ["Your designer's pay", "Say: \"Wages are our biggest cost.\""], ["The AI bill for each chatbot reply", "Say: \"Each chat costs us about two cents.\""], ["Rent for your office", "Say: \"Rent is a fixed cost.\""],
  ["Your accountant's bill", "Say: \"The accountant costs us $1,500 a year.\""], ["Tools you pay for every month", "Say: \"Our software tools cost $220 a month.\""], ["The fee a card company takes from each sale", "Say: \"Card fees take a small cut of every payment.\""], ["A freelancer's invoice to you", "Say: \"We paid a freelancer to edit the video.\""], ["Business insurance", "Say: \"Insurance is due every March.\""],
  ["Fuel to visit a client", "Say: \"Travel is a small cost for local jobs.\""], ["Super you pay for your staff", "Say: \"We pay super on top of wages.\""], ["Stock photos you buy", "Say: \"We spend a little on photos.\""], ["The phone plan for your team", "Say: \"Phones cost us $90 a month.\""], ["Renewing your own domain name", "Say: \"The domain costs twenty dollars a year.\""],
];

const articleCards = (): SortCard[] => ARTICLE_ITEMS.map(([w, why]) => {
  const art = articleFor(w.split(" ")[0]!), other = art === "a" ? "an" : "a";
  return { id: `a:${w}`, text: w, side: art === "a" ? "left" : "right", answer: `${art} ${w}`, why, mistake: { wrong: `${other} ${w}`, right: `${art} ${w}`, tag: /^[A-Z][A-Z0-9]+\b/.test(w) ? "g-articles-abbreviations" : "g-articles-a-or-an-sound" } };
});
const countCards = (): SortCard[] => [
  ...COUNT.map(([one, many]): SortCard => ({ id: `c:${one}`, text: one, side: "left", answer: many, why: `You can count it: ${articleFor(one)} ${one}, ${many}.` })),
  ...NO_COUNT.map(([w, say, wrong]): SortCard => ({ id: `c:${w}`, text: w, side: "right", answer: say, why: `Say "${say}", never "${wrong}".`, mistake: { wrong, right: say, tag: "g-noun-uncountable" } })),
];
const moneyCards = (): SortCard[] => [
  ...REVENUE.map(([t, why]): SortCard => ({ id: `m:${t}`, text: t, side: "right", answer: "Revenue in", why })),
  ...COSTS.map(([t, why]): SortCard => ({ id: `m:${t}`, text: t, side: "left", answer: "Cost out", why })),
];
const safeCards = (aussie: AussiePhrase[]): SortCard[] => aussie.map((a) => ({
  id: a.id, text: a.phrase, sub: a.meaning, side: a.use === "client-safe" ? "right" : "left", saveId: a.id,
  answer: { "client-safe": "Client-safe", "casual-only": "Casual only", "understand-only": "Understand it, do not say it" }[a.use],
  why: a.use === "client-safe" ? a.example : a.use === "casual-only" ? "Fine with friends and people you know well. Not for a new client." : "Know what it means when you hear it. From you, it can sound rude or strange.",
}));
/** Tired = everyone uses it. Fresh = the replacements we teach. Words in the middle stay out. */
export function freshCards(trends: TrendWord[]): SortCard[] {
  const tired = trends.filter((t) => t.tiredness === 3), known = new Set(trends.map((t) => t.word.toLowerCase())), out = new Map<string, SortCard>();
  for (const t of tired) {
    out.set(t.word.toLowerCase(), { id: t.id, text: t.word, side: "left", answer: "Tired", why: `Everyone writes it. Try "${t.fresher[0]}" instead.`, saveId: t.id });
    for (const f of t.fresher) if (!known.has(f.toLowerCase()) && !out.has(f.toLowerCase())) { out.set(f.toLowerCase(), { id: `${t.id}:${f}`, text: f, side: "right", answer: "Fresh", why: `Plain and exact. Use it instead of "${t.word}".` }); break; }
  }
  return [...out.values()];
}

export type SwipeLib = { aussie: AussiePhrase[]; trends: TrendWord[] };
const all = (id: DeckId, lib: SwipeLib): SortCard[] => (id === "article" ? articleCards() : id === "count" ? countCards() : id === "money" ? moneyCards() : id === "safe" ? safeCards(lib.aussie) : freshCards(lib.trends));
export const ROUND = 20;
/** Both sides have enough cards for a fair round. */
export const deckReady = (id: DeckId, lib: SwipeLib) => { const c = all(id, lib), l = c.filter((x) => x.side === "left").length; return l >= 6 && c.length - l >= 6; };

/** Twenty cards, about half on each side, with no long run on one side. */
export function dealDeck(id: DeckId, lib: SwipeLib, rng: Rng): SortCard[] {
  const cards = shuffle(all(id, lib), rng), left = cards.filter((c) => c.side === "left"), right = cards.filter((c) => c.side === "right");
  const wantLeft = Math.min(left.length, Math.max(ROUND - right.length, 9 + Math.floor(rng() * 3)));
  const pool = { left: left.slice(0, wantLeft), right: right.slice(0, ROUND - wantLeft) }, out: SortCard[] = [];
  while (pool.left.length || pool.right.length) {
    const run = out.length >= 3 && out.slice(-3).every((c) => c.side === out.at(-1)!.side) ? out.at(-1)!.side : null;
    const total = pool.left.length + pool.right.length;
    let side: Side = rng() * total < pool.left.length ? "left" : "right";
    if (side === run) side = side === "left" ? "right" : "left";
    if (!pool[side].length) side = side === "left" ? "right" : "left";
    out.push(pool[side].pop()!);
  }
  return out;
}
export const answerLine = (deck: Deck, c: SortCard) => (deck.id === "article" || deck.id === "count" ? c.answer : `${capital(c.text)}: ${c.answer.toLowerCase()}`);
