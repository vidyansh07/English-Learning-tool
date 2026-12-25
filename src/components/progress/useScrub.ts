"use client";
/** Which point of a chart is being read: by finger, mouse or arrow keys. */
import { useState, type KeyboardEvent, type PointerEvent } from "react";

export function useScrub(n: number, spread: "points" | "bands") {
  const [at, setAt] = useState<number | null>(null), clamp = (i: number) => Math.min(n - 1, Math.max(0, i));
  const move = (e: PointerEvent<HTMLElement>) => { const b = e.currentTarget.getBoundingClientRect(), x = (e.clientX - b.left) / b.width; setAt(clamp(spread === "points" ? Math.round(x * (n - 1)) : Math.floor(x * n))); };
  const key = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (step) { e.preventDefault(); setAt((i) => clamp((i ?? n - 1) + (i === null ? 0 : step))); } else if (e.key === "Escape") setAt(null);
  };
  // A finger that lifts keeps the last reading on screen; a mouse that leaves clears it.
  return { at, plot: { tabIndex: 0, onPointerMove: move, onPointerDown: move, onPointerLeave: (e: PointerEvent) => { if (e.pointerType === "mouse") setAt(null); }, onKeyDown: key, onBlur: () => setAt(null) } };
}
