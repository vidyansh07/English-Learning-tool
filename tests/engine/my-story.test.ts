/** My Story: what a B1 learner really types, and what the scripts may use. */
import { describe, expect, it } from "vitest";
import { hintsFor, openFixes, readyAnswer, readyFacts, sentenceFor } from "@/engine/facts/checks";
import { blockedSlots, missingSlots, segments } from "@/app/(app)/my-story/fill";
import { fillSlots, SLOT_INFO } from "@/content/slots";
import { SLOTS, type Slot } from "@/content/schema";
import { checkGrammar } from "@/engine/grammar-check";

/** Fine as they are: no real hint, and the script uses the same words. */
const GOOD: Partial<Record<Slot, string[]>> = {
  name: ["Asha", "Ravi Kumar", "Priya", "Jean-Paul", "Mary Ann", "Dev", "Siân", "Dr Mehta", "Ana de Souza"],
  role: ["the founder", "a product designer", "an AI engineer", "the owner", "one of the founders", "your new account manager", "self-employed", "a co-founder", "the founder and CEO", "a freelance web developer", "the head of sales", "head of growth", "in charge of sales", "an electrician", "a business owner", "the person who answers the phone"],
  business: ["Brightloop", "brightloop.ai", "Bright Loop Digital", "AM Studio", "The Growth Desk", "Asha & Co", "NexaCare", "iBuild", "24/7 Reception"],
  city: ["Melbourne", "New Delhi", "Sydney CBD", "Western Sydney", "Melbourne, Australia", "Australia", "Port Macquarie", "Geelong", "Perth and Bunbury"],
  client: ["Liam", "Dr Chen", "Priya", "Sarah-Jane", "Tom"],
  service: ["AI assistants and marketing systems", "websites and apps", "AI agents for clinics", "booking software for gyms", "landing pages that sell", "automation for small teams", "websites, ads and AI receptionists", "simple tools for busy owners", "brands", "chatbots for real estate agents", "AI voice agents", "short videos for Instagram", "marketing systems", "custom CRMs", "digital products", "websites that bring in bookings", "content for busy founders", "lead generation systems", "online courses", "everything a clinic needs to get booked", "AI tools that save time", "social media management", "SaaS products", "apps for iPhone and Android", "AI employees", "full websites with booking"],
  audience: ["small clinics", "NDIS providers", "small service businesses", "busy owners", "real estate agents", "founders who hate writing", "people who run cafes", "restaurants and cafes in Melbourne", "tradies", "women who run a business from home", "allied health clinics", "local businesses", "first-time founders", "care teams", "doctors, dentists and physios", "small and medium businesses", "companies with fewer than 20 people", "coaches and consultants", "beauty salons", "parents", "SMEs", "startups", "people with no time", "the elderly", "small businesses that miss calls", "B2B companies"],
  problem: ["missed calls", "slow replies to new enquiries", "too much admin", "not enough leads", "low sales", "finding new clients", "no-shows", "a slow website", "getting repeat customers", "too many tools and no system", "missing calls and losing customers", "lack of time", "their website", "cash flow", "bad reviews", "managing bookings by hand", "customer service after hours", "being invisible on Google", "keeping up with messages", "staff who leave", "high ad costs", "data entry", "poor website traffic", "calls that nobody answers", "how to get clients online", "not getting leads", "high staff costs", "staff shortage", "missing customer calls", "client communication", "answering the same question again and again", "follow-ups", "phone calls", "appointment booking"],
  price: ["$2,400 a month", "$1,200", "from $900", "between $500 and $2,000", "$49 per user per month", "$1,200 for setup, then $300 a month", "about $3,500", "$99 a week", "1,200 Australian dollars", "less than one missed job", "three hundred dollars a month", "$1.50 per call", "10% of the sales we bring in", "$15,000 for the first version", "$80 an hour", "₹50,000 a month", "$3,000 plus GST", "two thousand dollars", "$0 for the first month", "$999 only"],
  project: ["an AI booking assistant", "a website for a dental clinic", "a voice agent that answers calls after hours", "an app for support workers", "our own CRM", "Bookly", "Brightloop Desk", "a landing page for a gym", "an online store for a local bakery", "booking software for a clinic", "a chatbot that answers clients in Hindi and English", "an Instagram campaign for a cafe", "two AI agents for one clinic", "a simple dashboard for care teams", "an NDIS rostering tool", "a hotel booking system", "a one-page website", "Kooka", "automation of invoices", "a tool which writes emails"],
  solution: ["answers every enquiry in under a minute", "answers calls after hours", "is available day and night", "can answer any question about the clinic", "saves the owner two hours a day", "picks up the call and books the client", "never misses a call", "automatically replies to every message", "helps clients book online", "lets clients book and pay online", "sends a reminder and asks for a review", "has a simple dashboard", "reminds clients to confirm or cancel", "works on any phone", "reads the message, then writes a reply", "books appointments", "will answer in ten languages", "discusses the price with the client", "always replies in under a minute", "tracks calls and texts", "handles booking and support", "works day and night", "makes booking easy", "gives clients an answer in seconds", "takes calls, books jobs and sends a summary", "doesn't need training"],
  result: ["31 extra bookings in the first month", "38% more booked calls in eight weeks", "12 hours saved every week", "double the bookings in two months", "a 40% increase in calls", "no missed calls for three months", "$20,000 in new sales", "twice as many leads", "three new clients in one week", "saving 12 hours a week", "fewer no-shows: from ten a week to two", "half the admin time", "200 new followers a month", "a fully booked calendar for six weeks", "one new client every day", "5 star reviews from 40 patients", "sales that doubled in three months", "one extra client per week", "a happy client and 20 new bookings", "more than 100 bookings", "their first 100 customers", "a full calendar"],
  stack: ["a chat model, their calendar and a simple dashboard", "Google Calendar and a voice model", "their website and WhatsApp", "a spreadsheet", "a voice model, their calendar and a dashboard", "Shopify and Meta ads", "simple automation tools", "no-code tools", "ChatGPT and their booking system", "Canva and CapCut", "a database, a form and email"],
  vision: ["make every small business as responsive as a big one", "help 1,000 clinics answer every call", "build the best AI agency in Australia", "become the first name clinics think of", "be a trusted partner for care teams", "open an office in Sydney", "give every small clinic a front desk that never sleeps", "grow to ten people", "run a business that does not need me every day", "work with clients all over Australia", "reach 100 clients", "have offices in three cities", "be number one in Melbourne", "earn enough to hire a team", "teach other founders to use AI", "make good marketing cheap", "sell our own software", "stop doing admin by hand", "retire early", "go global", "travel and work", "make my family proud", "not work on weekends", "win ten big clients"],
};
/** Repaired without asking: the script uses the second form, and one tap puts it in the field. */
const REPAIRED: Partial<Record<Slot, [string, string][]>> = {
  name: [["asha", "Asha"], ["ravi kumar", "Ravi Kumar"], ["I'm Asha", "Asha"], ["My name is asha.", "Asha"], ["myself Ravi", "Ravi"], ["Hi, I am priya", "Priya"]],
  role: [["founder", "the founder"], ["Founder", "the founder"], ["owner", "the owner"], ["CEO", "the CEO"], ["business owner", "a business owner"], ["web developer", "a web developer"], ["AI engineer", "an AI engineer"], ["I am the founder", "the founder"], ["i'm designer", "a designer"], ["Marketing manager", "a marketing manager"], ["founder and ceo", "the founder and CEO"], ["co-founder", "a co-founder"], ["freelancer", "a freelancer"], ["my role is director.", "the director"]],
  business: [["my business is called Brightloop", "Brightloop"], ["Our company name is Brightloop", "Brightloop"], ["it's called Brightloop.", "Brightloop"]],
  city: [["melbourne", "Melbourne"], ["in Melbourne", "Melbourne"], ["new delhi", "New Delhi"], ["we are based in sydney", "Sydney"], ["Melbourne, australia", "Melbourne, Australia"], ["based in gold coast", "Gold Coast"]],
  client: [["liam", "Liam"], ["Hi Sarah", "Sarah"], ["my client is tom", "Tom"]],
  service: [["AI agent for business", "AI agents for business"], ["AI agent", "AI agents"], ["website and app", "websites and apps"], ["an AI agent for clinics", "AI agents for clinics"], ["we build websites", "websites"], ["We make website for small business", "websites for small business"], ["ai chatbot for clinic", "AI chatbots for clinics"], ["build landing page", "landing pages"], ["creating mobile app", "mobile apps"], ["softwares", "software"], ["website, landing page and logo", "websites, landing pages and logos"], ["our service is AI receptionist", "AI receptionists"], ["marketing system for gyms.", "marketing systems for gyms"], ["custom software and automation tool", "custom software and automation tools"]],
  audience: [["business owner", "business owners"], ["small business", "small businesses"], ["clinic", "clinics"], ["we help small clinics", "small clinics"], ["for NDIS provider", "NDIS providers"], ["ndis provider", "NDIS providers"], ["a small clinic", "small clinics"], ["every small business", "small businesses"], ["restaurant and cafe owner", "restaurants and cafe owners"], ["small business in melbourne", "small businesses in Melbourne"], ["who need more clients", "people who need more clients"], ["helping local shop", "local shops"], ["doctor, dentist and physio clinic", "doctors, dentists and physio clinics"], ["clinic who want more booking", "clinics who want more bookings"], ["businessman", "businessmen"]],
  problem: [["missed call", "missed calls"], ["slow reply", "slow replies"], ["they struggle with slow replies", "slow replies"], ["to get new clients", "getting new clients"], ["get new client", "getting new clients"], ["find good staff", "finding good staff"], ["missing calls and losing customer", "missing calls and losing customers"], ["bad review and low sale", "bad reviews and low sales"], ["manage bookings", "managing bookings"], ["the main problem is missed calls", "missed calls"], ["too many message", "too many messages"], ["to manage their time", "managing their time"], ["no show and late payment.", "no show and late payments"]],
  price: [["1200 dollar", "$1,200"], ["1200", "$1,200"], ["$1200", "$1,200"], ["1200$", "$1,200"], ["$ 1200 a month", "$1,200 a month"], ["1200 dollars per month", "$1,200 per month"], ["it costs $900", "$900"], ["1.2k", "$1,200"], ["$1200/month", "$1,200 a month"], ["500 to 2000 dollars", "$500 to $2,000"], ["$500-$2000", "$500 to $2,000"], ["AUD 1500", "$1,500"], ["1500 AUD monthly", "$1,500 a month"], ["starting from 1200", "from $1,200"], ["from 1500 dollar.", "from $1,500"], ["we charge 80 dollars an hour", "$80 an hour"], ["between 500 and 2000", "between $500 and $2,000"], ["300 dollar per month", "$300 per month"], ["My price is 15000", "$15,000"]],
  project: [["AI receptionist", "an AI receptionist"], ["website for a clinic", "a website for a clinic"], ["Website for clinic", "a website for a clinic"], ["the booking app", "a booking app"], ["we built an AI booking assistant", "an AI booking assistant"], ["ai chatbot for a gym", "an AI chatbot for a gym"], ["booking system", "a booking system"], ["mobile application for NDIS provider", "a mobile application for an NDIS provider"], ["voice agent for my friend's clinic", "a voice agent for my friend's clinic"], ["a AI agent", "an AI agent"], ["SEO tool", "an SEO tool"], ["WhatsApp bot", "a WhatsApp bot"]],
  solution: [["it pick up the call and book", "picks up the call and books"], ["answer calls after hours", "answers calls after hours"], ["it answers every call", "answers every call"], ["fast and easy", "is fast and easy"], ["very good app", "is a very good app"], ["reply customers in second", "replies to customers in seconds"], ["not miss any call", "does not miss any call"], ["it reply to message automatically", "replies to message automatically"], ["automatically reply to every client", "automatically replies to every client"], ["answering calls", "answers calls"], ["answered all calls", "answers all calls"], ["to save time", "saves time"], ["have a dashboard", "has a dashboard"], ["send reminder to client", "sends reminders to clients"], ["the agent handles booking", "handles booking"], ["Save 2 hour every day", "saves 2 hours every day"], ["it will answer calls", "will answer calls"], ["answers the call and book the client", "answers the call and books the client"]],
  result: [["clinic got more booking", "more bookings"], ["they got 31 more bookings", "31 more bookings"], ["31 more booking in first month", "31 more bookings in the first month"], ["the result was 40% more calls", "40% more calls"], ["bookings increased by 40%", "40% more bookings"], ["increased sales by 30%", "30% more sales"], ["we got 20 new client", "20 new clients"], ["reduced no-shows by half", "half the no-shows"], ["saved 12 hours a week", "saving 12 hours a week"], ["it saved him 3 hours every day", "saving 3 hours every day"], ["sales doubled in two months", "double the sales in two months"], ["get more customers", "more customers"], ["more booking", "more bookings"], ["happy client", "happy clients"], ["clinic grow 30%", "30% growth"], ["their sales increased", "more sales"], ["sales are up by 20%", "20% more sales"], ["less missed calls", "fewer missed calls"], ["5000 dollar in sales", "$5,000 in sales"], ["they doubled their sales", "double the sales"], ["increase in sales", "an increase in sales"], ["cost went down by 30%", "30% less cost"]],
  stack: [["we used a chat model and their calendar", "a chat model and their calendar"], ["chat model and calendar", "a chat model and a calendar"], ["using ChatGPT and their calendar", "ChatGPT and their calendar"], ["chatgpt and google calendar", "ChatGPT and a Google calendar"]],
  vision: [["become number one AI company", "become the number one AI company"], ["we want to help 1,000 clinics", "help 1,000 clinics"], ["to open an office in sydney", "open an office in Sydney"], ["becoming the best agency in Australia", "become the best agency in Australia"], ["number one company in AI", "become the number one company in AI"], ["become big company", "become a big company"], ["the best AI agency in Melbourne", "become the best AI agency in Melbourne"], ["In five years, we want to have ten offices", "have ten offices"], ["build big company", "build a big company"], ["my dream is to help every clinic.", "help every clinic"], ["be millionaire", "be a millionaire"], ["helping 500 small business", "help 500 small businesses"], ["become no 1 in Australia", "become number one in Australia"]],
};
/** These need the learner: the script keeps its example. The second value is the one-tap offer, if we have one. */
const BLOCKED: Partial<Record<Slot, [string, string?][]>> = {
  name: [["I run a company in Melbourne and I love AI"], ["आशा"]],
  role: [["I run a business", "the owner"], ["running AI agency", "the owner"], ["building AI agents"], ["none"]],
  business: [["no"], ["not yet"]],
  city: [["online"], ["I work from my home with clients all over"], ["remote"]],
  client: [["n/a"]],
  service: [["we help clinics get more bookings"], ["helping clinics"], ["nothing"], ["automate the calls"], ["it answers the phone"]],
  audience: [["everyone", "businesses of every size"], ["real estate", "real estate businesses"], ["NDIS", "NDIS providers"], ["get more clients"], ["anyone", "businesses of every size"]],
  problem: [["they are missing the calls and losing customer", "missing the calls and losing customers"], ["they miss calls", "missing calls"], ["they don't have time", "not having time"], ["clients can't find them on Google", "not being able to find them on Google"], ["their phone is always busy", "a phone that is always busy"], ["people don't answer"], ["don't have enough leads", "not having enough leads"], ["nobody answers the phone", "answering the phone"], ["business owners waste time on admin", "wasting time on admin"], ["the website is slow", "a website that is slow"]],
  price: [["free"], ["depends on the project"], ["not expensive"], ["it depends"], ["cheap"], ["call me"]],
  project: [["websites for clinics", "a website for clinics"], ["helping a clinic to get bookings"], ["I don't have"], ["it answers calls"]],
  solution: [["clients can book online", "lets clients book online"], ["automatic reply to clients"], ["the best app"]],
  result: [["very good"], ["client is happy"], ["they love it"], ["the owner was very happy"], ["good"]],
  stack: [["it is made with AI"], ["i don't know"]],
  vision: [["100 clients", "reach 100 clients"], ["a big company in Australia", "build a big company in Australia"], ["more clients", "reach more clients"], ["my own office", "build my own office"]],
};
const all = <T,>(x: Partial<Record<Slot, T[]>>) => (Object.entries(x) as [Slot, T[]][]).flatMap(([slot, list]) => list.map((v) => [slot, v] as const));
const real = (slot: Slot, v: string) => hintsFor(slot, v).filter((h) => !h.soft);

describe("My Story answers", () => {
  it("has enough realistic answers for every part of the form", () => {
    const groups: Slot[][] = [["name", "role", "business", "city", "client"], ["service", "audience", "problem", "price"], ["project", "solution", "result", "stack", "vision"]];
    for (const g of groups) expect(g.reduce((n, k) => n + (GOOD[k]?.length ?? 0) + (REPAIRED[k]?.length ?? 0) + (BLOCKED[k]?.length ?? 0), 0)).toBeGreaterThanOrEqual(60);
  });
  it.each(all(GOOD))("%s: leaves \"%s\" alone", (slot, v) => {
    expect(real(slot, v)).toEqual([]);
    expect(readyAnswer(slot, v)).toBe(v);
  });
  it.each(all(REPAIRED))("%s: repairs %s", (slot, [raw, want]) => {
    expect(readyAnswer(slot, raw)).toBe(want);
    if (raw.replace(/\.$/, "") !== want) { const h = real(slot, raw)[0]; expect(h?.text.length).toBeGreaterThan(10); expect(h?.fix).toBe(want); }
  });
  it.each(all(BLOCKED))("%s: keeps %s out of scripts", (slot, [raw, fix]) => {
    expect(readyAnswer(slot, raw)).toBeNull();
    const h = real(slot, raw)[0];
    expect(h?.text.length).toBeGreaterThan(10);
    expect(h?.fix).toBe(fix);
  });
  it("offers only fixes that fit, so one tap is enough", () => {
    for (const [slot, v] of [...all(REPAIRED), ...all(BLOCKED)]) { const fix = real(slot, v[0])[0]?.fix; if (fix) expect([slot, fix, real(slot, fix)]).toEqual([slot, fix, []]); }
  });
  it("the examples and the finished sentences pass the grammar check", () => {
    for (const slot of SLOTS) { expect(readyAnswer(slot, SLOT_INFO[slot].sample)).toBe(SLOT_INFO[slot].sample); expect(hintsFor(slot, SLOT_INFO[slot].sample)).toEqual([]); }
    for (const [slot, [, want]] of all(REPAIRED)) expect([want, checkGrammar(sentenceFor(slot, want!))]).toEqual([want, []]);
  });
  it("is quiet while the field is empty", () => { for (const slot of SLOTS) { expect(hintsFor(slot, "  ")).toEqual([]); expect(readyAnswer(slot, " . ")).toBeNull(); } });
});

describe("readyFacts", () => {
  /** Exactly what the reviewer typed. */
  const typed = { service: "AI agent for business", audience: "business owner", problem: "they are missing the calls and losing customer", price: "1200 dollar", project: "AI receptionist", solution: "it pick up the call and book", result: "clinic got more booking", vision: "become number one AI company", city: "melbourne", onboarded: true } as const;
  it("keeps what fits, repairs what is safe and leaves the rest out", () => {
    expect(readyFacts(typed)).toEqual({ service: "AI agents for business", audience: "business owners", price: "$1,200", project: "an AI receptionist", solution: "picks up the call and books", result: "more bookings", vision: "become the number one AI company", city: "Melbourne" });
    expect(openFixes(typed)).toEqual(["problem"]);
    expect(readyFacts(typed)).toBe(readyFacts(typed));
  });
  it("gives a script without broken sentences", () => {
    const text = fillSlots("We build {service} for {audience}. One client was struggling with {problem}, so we built {project}. It {solution}. The result was {result}. It costs {price}.", readyFacts(typed));
    expect(text).toBe("We build AI agents for business for business owners. One client was struggling with slow replies to new enquiries, so we built an AI receptionist. It picks up the call and books. The result was more bookings. It costs $1,200.");
    expect(checkGrammar(text)).toEqual([]);
  });
  it("shows the example for an answer that waits, and does not call it missing", () => {
    const parts = segments("They struggle with {problem}. We are in {city}. It costs {price}.", { problem: typed.problem, city: typed.city });
    expect(parts.map((p) => p.text).join("")).toBe("They struggle with slow replies to new enquiries. We are in Melbourne. It costs $2,400 a month.");
    expect(blockedSlots(parts)).toEqual(["problem"]);
    expect(missingSlots(parts)).toEqual(["price"]);
  });
});
