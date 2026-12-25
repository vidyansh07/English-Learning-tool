"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/** True when the device asks for less movement. CSS handles itself; this is for JavaScript animation. */
export function useCalmMotion(): boolean {
  const [calm, set] = useState(false);
  useEffect(() => {
    const q = matchMedia("(prefers-reduced-motion: reduce)"), read = () => set(q.matches);
    read();
    q.addEventListener("change", read);
    return () => q.removeEventListener("change", read);
  }, []);
  return calm;
}

/** Counts playing time. Time with the tab hidden does not count. */
export function useStopwatch(running: boolean): { seconds: number; ms: () => number; reset: () => void } {
  const c = useRef({ total: 0, from: 0 }), [seconds, setSeconds] = useState(0);
  const ms = useCallback(() => c.current.total + (c.current.from ? performance.now() - c.current.from : 0), []);
  const reset = useCallback(() => { c.current.total = 0; if (c.current.from) c.current.from = performance.now(); setSeconds(0); }, []);
  useEffect(() => {
    if (!running) return;
    const r = c.current;
    const go = () => { if (!r.from) r.from = performance.now(); }, stop = () => { if (r.from) { r.total += performance.now() - r.from; r.from = 0; } };
    const seen = () => (document.visibilityState === "hidden" ? stop() : go());
    seen();
    const t = setInterval(() => setSeconds(Math.floor(ms() / 1000)), 250);
    document.addEventListener("visibilitychange", seen);
    return () => { stop(); clearInterval(t); document.removeEventListener("visibilitychange", seen); };
  }, [running, ms]);
  return { seconds, ms, reset };
}
export const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;

/** Window key handler that stays quiet while the learner types in a field, uses a shortcut or has a dialog open. */
export function useKeys(on: boolean, handle: (e: KeyboardEvent) => void): void {
  const f = useRef(handle);
  f.current = handle;
  useEffect(() => {
    if (!on) return;
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.ctrlKey || e.metaKey || e.altKey || t?.closest("input, textarea, select, [contenteditable], dialog")) return;
      f.current(e);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [on]);
}
