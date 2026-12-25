/** What the melody tool asks for and how it reads the result. Pure, so the words can be tested. */
import type { Ending, Move } from "./pitch";

export type Tone = "statement" | "question" | "list" | "price";
export interface ToneInfo { label: string; aim: string; want: Move; /** The usual shape, 0 low to 1 high, over the length of the sentence. */ shape: [number, number][]; lines: string[]; lesson: string }
export const TONES: Record<Tone, ToneInfo> = {
  statement: { label: "Fact", aim: "Let your voice drop on the last word. A fall sounds sure.", want: "down", lesson: "a-falling-tone",
    shape: [[0, 0.5], [0.3, 0.62], [0.62, 0.56], [0.76, 0.74], [1, 0.08]], lines: ["We can start on Monday.", "We finished the project last week.", "The result was better than we planned.", "I'll send you the plan today.", "Your team keeps full control."] },
  question: { label: "Question", aim: "For a yes or no question, let your voice climb to the end.", want: "up", lesson: "a-rising-tone",
    shape: [[0, 0.46], [0.35, 0.4], [0.68, 0.3], [0.82, 0.42], [1, 0.95]], lines: ["Does that make sense?", "Does Friday suit you?", "Would you like to see it?", "Is the budget ready?", "Can I ask you something?"] },
  list: { label: "List", aim: "Go up on each item, then fall on the last one.", want: "down", lesson: "a-list-tone",
    shape: [[0, 0.4], [0.2, 0.74], [0.32, 0.42], [0.55, 0.78], [0.68, 0.66], [0.78, 0.74], [1, 0.08]], lines: ["It answers calls, books jobs, and sends invoices.", "You get a plan, a price, and a date.", "We design, build, and support it.", "Calls, emails, and texts."] },
  price: { label: "Price", aim: "Say the number, fall, and stop. No “okay?” at the end.", want: "down", lesson: "a-falling-tone",
    shape: [[0, 0.52], [0.35, 0.66], [0.62, 0.8], [1, 0.05]], lines: ["It's four thousand dollars.", "The setup is nine hundred dollars.", "It's twelve hundred dollars a month.", "The total is fifteen thousand dollars."] },
};
export const TONE_IDS = Object.keys(TONES) as Tone[];

export interface Reading { title: string; detail: string; /** Did the end match the usual shape? null when we cannot tell. */ fits: boolean | null }
/** Say what the picture shows. Never a score: many good speakers break these patterns on purpose. */
export function readMelody(tone: Tone, end: Ending, voiced: number, groups: Move[] = []): Reading {
  if (voiced < 0.4 || end.move === "unclear") return { fits: null, title: "Not enough voice to see a shape", detail: "Say the whole line in your normal voice, a little closer to the microphone. A quiet room helps." };
  const { want } = TONES[tone], fits = end.move === want;
  if (tone === "question") return fits
    ? { fits, title: "Your voice went up at the end", detail: "That is the usual shape for a yes or no question. Your client knows it is their turn." }
    : end.move === "down" ? { fits, title: "Your voice went down at the end", detail: "People will still understand, but it can sound like a statement. Start the last word lower, then climb." }
    : { fits, title: "Your voice stayed level at the end", detail: "Make the last word climb more than feels normal. It will sound friendly, not strange." };
  const sure = tone === "price" ? "The price sounds decided. Now stay silent and let them answer." : tone === "list" ? listDetail(groups) : "That is the shape of someone who is sure.";
  if (fits) return { fits, title: "Your voice went down at the end", detail: sure };
  if (end.move === "up") return { fits, title: "Your voice went up at the end", detail: tone === "price" ? "On a price, a rise can sound like “is that okay?”. Say the last word lower than the word before it." : tone === "list" ? "A rise says “there is more to come”. Fall on the last item to show the list is finished." : "Australians do this too, to check you are with them. When you want to sound certain, let the last word drop." };
  return { fits, title: "Your voice stayed level at the end", detail: tone === "list" ? "Let the last item drop clearly, so your client knows the list is finished." : "It was close. Start the last word a little higher, then let it fall." };
}
function listDetail(groups: Move[]): string {
  const before = groups.slice(0, -1);
  if (before.length < 2) return "The list sounds finished. Try a short pause after each item, so each one gets its own little rise.";
  const ups = before.filter((m) => m === "up").length;
  return ups === before.length ? "Up on the items, down on the last one. That is a finished list." : `The end is right. ${ups === 0 ? "None" : `Only ${ups}`} of the first ${before.length} items went up. Lift each one a little: it says “wait, there is more”.`;
}
