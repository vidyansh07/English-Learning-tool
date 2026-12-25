import Link from "next/link";
import type { CSSProperties } from "react";
import { Animal } from "@/components/art/Animal";
import { Bubble } from "@/components/ui";
import counts from "@/content/generated/counts.json";
import s from "./library.module.css";

type Colour = "lagoon" | "wattle" | "gum" | "bottlebrush" | "jacaranda" | "reef";
/** w and x: how wide each book is and how far it sticks out, so the pile looks used. */
const BOOKS: { href: string; title: string; line: string; n: number; colour: Colour; w: number; x: number; h: number }[] = [
  { href: "/words", title: "Words", line: "Strong ones for tired ones", n: counts.words, colour: "jacaranda", w: 90, x: 4, h: 70 },
  { href: "/words/very", title: "Instead of very", line: "One word does the job of two", n: counts.upgrades, colour: "wattle", w: 86, x: 9, h: 60 },
  { href: "/words/pairs", title: "Easily confused", line: "Revenue or profit, affect or effect", n: counts.pairs, colour: "bottlebrush", w: 95, x: 1, h: 60 },
  { href: "/grammar", title: "Grammar", line: "a, an and the come first", n: counts.grammar, colour: "reef", w: 91, x: 7, h: 70 },
  { href: "/blueprints", title: "Blueprints", line: "What to say, step by step", n: counts.blueprints, colour: "lagoon", w: 97, x: 0, h: 74 },
  { href: "/phrases", title: "Phrases", line: "Ready lines for client talks", n: counts.phrases, colour: "gum", w: 92, x: 5, h: 62 },
  { href: "/jargon", title: "Jargon", line: "Tech and money in plain words", n: counts.jargon, colour: "wattle", w: 95, x: 3, h: 66 },
  { href: "/stories", title: "Stories", line: "Short reads to retell", n: counts.stories, colour: "bottlebrush", w: 88, x: 10, h: 60 },
  { href: "/social", title: "Hooks and internet words", line: "For reels, posts and captions", n: counts.trends + counts.hooks, colour: "jacaranda", w: 96, x: 2, h: 62 },
  { href: "/accent", title: "Accent", line: "Sounds, mouth and rhythm", n: counts.sounds, colour: "reef", w: 93, x: 6, h: 66 },
  { href: "/accent/stress", title: "Word stress", line: "Find the strong beat", n: counts.stress, colour: "gum", w: 97, x: 1, h: 60 },
  { href: "/accent/aussie", title: "Australian phrases", line: "Flat out, touch base, no worries", n: counts.aussie, colour: "lagoon", w: 100, x: 0, h: 70 },
];
export function Pile() {
  return (
    <nav aria-label="Shelves">
      <div className={s.sitter}><Animal name="platypus" mood="happy" size={96} title="Platy" /><Bubble className="grow"><p>Pick a book, or search. Tap a heart to keep what you find.</p></Bubble></div>
      <ul className={s.pile}>
        {BOOKS.map((b) => <li key={b.href}><Link href={b.href} className={`${s.book} ${s[b.colour]}`} style={{ "--w": `${b.w}%`, "--x": `${b.x}%`, "--h": `${b.h}px` } as CSSProperties}><span><strong>{b.title}</strong><small>{b.line}</small></span><b>{b.n > 0 && b.n}</b></Link></li>)}
      </ul>
      <div className={s.floor} />
    </nav>
  );
}
