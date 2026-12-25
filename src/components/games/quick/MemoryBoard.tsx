"use client";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { Icon } from "@/components/ui";
import type { CardFace } from "./memory";
import s from "./memory.module.css";

interface Props { cards: CardFace[]; open: number[]; found: Set<number>; /** The two open cards do not match. */ wrong: boolean; long: boolean; hindi: boolean; onFlip: (i: number) => void }

/** The grid of cards. One tab stop; arrow keys move between cards. */
export function MemoryBoard({ cards, open, found, wrong, long, hindi, onFlip }: Props) {
  const grid = useRef<HTMLDivElement>(null), [at, setAt] = useState(0);
  const move = (e: KeyboardEvent) => {
    const cols = getComputedStyle(grid.current!).gridTemplateColumns.split(" ").length;
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
    const to = e.key === "Home" ? 0 : e.key === "End" ? cards.length - 1 : step ? at + step : -1;
    if (step || e.key === "Home" || e.key === "End") e.preventDefault();
    if (to < 0 || to >= cards.length) return;
    setAt(to);
    (grid.current!.children[to] as HTMLElement).focus();
  };
  return (
    <div ref={grid} className={s.grid} data-count={cards.length} role="group" aria-label={`${cards.length} cards. Use the arrow keys to move and Enter to flip.`} onKeyDown={move}>
      {cards.map((c, i) => <FlipCard key={c.key} card={c} n={i + 1} up={open.includes(i)} found={found.has(c.pair)} wrong={wrong && open.includes(i)} long={long && c.side === "b"} lang={hindi && c.side === "b" ? "hi" : undefined} focusable={i === at} onFocus={() => setAt(i)} onFlip={() => onFlip(i)} />)}
    </div>
  );
}

function FlipCard({ card, n, up, found, wrong, long, lang, focusable, onFocus, onFlip }: { card: CardFace; n: number; up: boolean; found: boolean; wrong: boolean; long: boolean; lang?: string; focusable: boolean; onFocus: () => void; onFlip: () => void }) {
  const show = up || found;
  // The word leaves the page once the card has turned over, so nothing can read a closed card.
  const [text, setText] = useState("");
  useEffect(() => {
    if (show) { setText(card.text); return; }
    const t = setTimeout(() => setText(""), 320);
    return () => clearTimeout(t);
  }, [show, card.text]);
  const longest = Math.max(4, ...card.text.split(/[\s-]+/).map((w) => w.length));
  return (
    <button type="button" className={s.card} data-up={show || undefined} data-found={found || undefined} data-wrong={wrong || undefined} data-side={card.side} tabIndex={focusable ? 0 : -1} onFocus={onFocus} onClick={onFlip}
      aria-label={found ? `Card ${n}: ${card.text}. Pair found` : show ? `Card ${n}: ${card.text}` : `Card ${n}, face down`} aria-disabled={show || undefined}>
      <span className={s.turn} style={{ "--len": longest } as CSSProperties} aria-hidden="true">
        <span className={s.back}><Bubbles /></span>
        <span className={`${s.front} ${long ? s.long : ""}`} lang={lang}><span>{text}</span>{found && <span className={s.tick}><Icon name="check" size={14} /></span>}</span>
      </span>
    </button>
  );
}
/** Card back: two speech bubbles that belong together. */
const Bubbles = () => (
  <svg viewBox="0 0 48 48" className={s.bubbles}>
    <path d="M10 8h17a5 5 0 0 1 5 5v7a5 5 0 0 1-5 5H17l-6 5v-5h-1a5 5 0 0 1-5-5v-7a5 5 0 0 1 5-5z" fill="var(--wattle)" />
    <path d="M38 20h-2v1a8 8 0 0 1-8 8h-7v2a5 5 0 0 0 5 5h5l6 5v-5h1a5 5 0 0 0 5-5v-6a5 5 0 0 0-5-5z" fill="currentColor" />
  </svg>
);
