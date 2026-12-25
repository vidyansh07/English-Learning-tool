/** What My Story asks for, in three small steps, and which scripts are built from the answers. */
import type { Slot } from "@/content/schema";

export const STEPS: { title: string; line: string; slots: Slot[] }[] = [
  { title: "You", line: "Who you are, and one client to practise with.", slots: ["name", "role", "business", "city", "client"] },
  { title: "Your offer", line: "What you sell, who it is for and what it costs.", slots: ["service", "audience", "problem", "price"] },
  { title: "Your proof", line: "One real project, its result, and where you are going.", slots: ["project", "solution", "result", "stack", "vision"] },
];
/** The facts of each step told as one short talk. Slots use the same shapes as the blueprints. */
export const STEP_TALK = [
  "Hi {client}, I'm {name}, and I'm {role}. My business is called {business}, and we're based in {city}.",
  "We build {service} for {audience}. Many of them struggle with {problem}. It costs {price}.",
  "Last year, we built {project}. It {solution}. The result was {result}. To build it, we used {stack}. In five years, we want to {vision}.",
];

export interface ScriptPart { id: string; name: string; ask: string; versions: { id: string; label: string }[] }
/** Eight moments in a client talk. Each version is a blueprint filled with the learner's facts. */
export const SCRIPTS: ScriptPart[] = [
  { id: "intro", name: "Introduction", ask: "So, what do you do?", versions: [{ id: "b-intro-ten-seconds", label: "10 sec" }, { id: "b-intro-thirty-seconds", label: "30 sec" }, { id: "b-intro-sixty-seconds", label: "60 sec" }] },
  { id: "project", name: "Project", ask: "Tell me about something you've built.", versions: [{ id: "b-explain-three-sentences", label: "Three sentences" }, { id: "b-explain-problem-solution-result", label: "Full story" }] },
  { id: "features", name: "Features", ask: "How does it work? How did you build it?", versions: [{ id: "b-features-stack-one-line", label: "One breath" }, { id: "b-features-how-built", label: "How I built it" }] },
  { id: "revenue", name: "Revenue", ask: "What does it cost, and how do you earn?", versions: [{ id: "b-money-say-your-price", label: "Your price" }, { id: "b-money-how-we-earn", label: "How you earn" }] },
  { id: "conclusion", name: "Conclusion", ask: "Can you sum that up for me?", versions: [{ id: "b-conclusion-one-line", label: "One line" }, { id: "b-conclusion-three-points", label: "Three points" }] },
  { id: "closing", name: "Closing", ask: "Okay. What happens now?", versions: [{ id: "b-closing-direct-ask", label: "Ask directly" }, { id: "b-closing-small-pilot", label: "Small first step" }] },
  { id: "vision", name: "Vision", ask: "Where do you see this in five years?", versions: [{ id: "b-vision-twenty-seconds", label: "20 sec" }, { id: "b-vision-investor-minute", label: "Investor minute" }] },
  { id: "reel", name: "Reel", ask: "You have three seconds before they scroll.", versions: [{ id: "b-intro-instagram-bio", label: "Pinned reel" }, { id: "b-hook-client-story-social", label: "Client story" }] },
];
export const SCRIPT_IDS = SCRIPTS.flatMap((p) => p.versions.map((v) => v.id));
