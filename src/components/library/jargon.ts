import type { JargonEntry } from "@/content/schema";

export type Area = JargonEntry["category"];
export const AREAS: { id: Area; title: string; line: string }[] = [
  { id: "ai", title: "AI and agents", line: "What the machine does, without the magic." },
  { id: "marketing", title: "Marketing", line: "Reach, clicks and leads that a shop owner can picture." },
  { id: "finance", title: "Money", line: "Revenue, margin and the numbers behind a business." },
  { id: "web", title: "Websites and apps", line: "What you build, and what keeps it running." },
  { id: "care", title: "Care and NDIS", line: "Words that providers and families use every day." },
  { id: "data", title: "Data", line: "What the numbers can show, and what they can't." },
];
export const areaOf = (id: Area) => AREAS.find((a) => a.id === id)!;
