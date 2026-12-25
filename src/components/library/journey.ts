import type { Blueprint, Channel, Domain, Stage } from "@/content/schema";

/** The client journey in the order it happens. The last two happen away from a single client. */
export const JOURNEY: { id: Stage; title: string; line: string }[] = [
  { id: "intro", title: "Introduce yourself", line: "Say who you are, and why it matters to them." },
  { id: "discovery", title: "Ask and listen", line: "Find the real problem before you offer anything." },
  { id: "explain", title: "Explain your project", line: "The problem, what you built, what changed." },
  { id: "features", title: "Show the features", line: "Turn each feature into something they can feel." },
  { id: "money", title: "Talk about money", line: "Say prices, revenue and profit in a calm voice." },
  { id: "proof", title: "Show proof", line: "Real results, told honestly." },
  { id: "objection", title: "Answer doubts", line: "Stay calm when they push back." },
  { id: "conclusion", title: "Conclude", line: "Bring it together, so everyone leaves with the same plan." },
  { id: "closing", title: "Close", line: "Ask for the decision, kindly and clearly." },
  { id: "followup", title: "Follow up", line: "Stay in touch without being a pest." },
  { id: "vision", title: "Share your vision", line: "For investors, partners and your own team." },
  { id: "hook", title: "Hook people online", line: "First lines for reels, posts and videos." },
];
export const journeyOf = (s: Stage) => JOURNEY.find((x) => x.id === s)!;
export const CHANNEL: Record<Channel, { label: string; icon: string }> = { call: { label: "Call", icon: "chat" }, video: { label: "Video", icon: "play" }, pitch: { label: "In person", icon: "user" }, email: { label: "Email", icon: "paper" }, whatsapp: { label: "WhatsApp", icon: "pen" } };
export const DOMAIN: Record<Domain, string> = { general: "Any business", ai: "AI and automation", marketing: "Marketing", web: "Websites and apps", care: "Care and NDIS" };
export const isWritten = (b: Pick<Blueprint, "channel">) => b.channel === "email" || b.channel === "whatsapp";
/** "45 seconds", "1 minute 30" */
export const timeText = (sec: number) => (sec < 60 ? `${sec} seconds` : `${Math.floor(sec / 60)} minute${sec >= 120 ? "s" : ""}${sec % 60 ? ` ${sec % 60}` : ""}`);
