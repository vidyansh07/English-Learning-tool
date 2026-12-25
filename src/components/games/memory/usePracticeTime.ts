"use client";
/** Real practice time for a long run of short turns. When the learner leaves in the middle, the time still counts. */
import { useEffect, useRef, useState } from "react";
import { saveNow, useStore } from "@/store/store";

/** A phone left on the table for an hour is not an hour of practice. */
const TURN_MAX = 3 * 60e3;
export function usePracticeTime(game: string) {
  const addPractice = useStore((s) => s.addPractice), [turns, setTurns] = useState(0);
  const c = useRef({ on: false, from: 0, sum: 0, turns: 0 });
  /** Takes in the time since the last look. A hidden page does not practise. */
  const add = () => { const t = c.current, now = Date.now(); if (t.from) t.sum += Math.min(now - t.from, TURN_MAX); t.from = t.on && !document.hidden ? now : 0; };

  useEffect(() => {
    const keep = () => { const t = c.current; if (!t.on) return; add(); if (t.turns && t.sum) { addPractice(game, t.sum); t.sum = 0; saveNow(); } };
    const seen = () => { if (document.hidden) keep(); else add(); };
    document.addEventListener("visibilitychange", seen);
    window.addEventListener("pagehide", keep);
    return () => { document.removeEventListener("visibilitychange", seen); window.removeEventListener("pagehide", keep); keep(); };
  }, [addPractice, game]);

  return {
    /** Turns finished since the start. */
    turns,
    start: () => { c.current = { on: true, from: Date.now(), sum: 0, turns: 0 }; setTurns(0); },
    turn: () => { add(); setTurns(++c.current.turns); },
    /** The run is over: its time in milliseconds. */
    stop: () => { add(); const ms = c.current.sum; c.current = { on: false, from: 0, sum: 0, turns: 0 }; setTurns(0); return ms; },
  };
}
