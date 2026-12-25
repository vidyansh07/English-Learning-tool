"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { PackItem, PackName } from "@/content/schema";
import { loadPack } from "@/content/load";
import { holdBadges, releaseBadges } from "@/components/exercise/NewBadges";
import { useScoreTalk, type TalkAbout } from "@/components/talk/Scorecard";
import type { Spoken } from "@/components/talk/TalkBox";
import type { TalkReport } from "@/engine/speech";
import { tokens } from "@/engine/text";

/** One content pack for a speaking game. `items` is null while it loads. */
export function usePack<P extends PackName>(name: P): { items: PackItem<P>[] | null; error: boolean; retry: () => void } {
  const [items, setItems] = useState<PackItem<P>[] | null>(null), [error, setError] = useState(false), [n, setN] = useState(0);
  useEffect(() => {
    let on = true;
    setError(false);
    loadPack(name).then((x) => { if (on) setItems(x); }, () => { if (on) setError(true); });
    return () => { on = false; };
  }, [name, n]);
  return { items, error, retry: () => setN((x) => x + 1) };
}

export interface Answer { spoken: Spoken; report: TalkReport }
/** Progress ignores talks under five words, so these are sent back for another go instead of being scored. */
export const MIN_WORDS = 5;

/**
 * Scores and saves one answer. Returns null when there is too little to score.
 * The microphone box frees its recording when it leaves the screen, so we keep our own link to it.
 * New badges wait for the result screen; when the learner leaves before it, they are shown the normal way.
 */
export function useAnswer(): (spoken: Spoken, about: TalkAbout) => Answer | null {
  const score = useScoreTalk(), urls = useRef<string[]>([]);
  useEffect(() => { const list = urls.current; return () => { list.forEach((u) => URL.revokeObjectURL(u)); list.length = 0; releaseBadges(); }; }, []);
  return (spoken, about) => {
    if (tokens(spoken.text).length < MIN_WORDS) return null;
    let audioUrl: string | undefined;
    if (spoken.audio?.size) { audioUrl = URL.createObjectURL(spoken.audio); urls.current.push(audioUrl); }
    const report = score(spoken, about);
    holdBadges();
    return { spoken: { ...spoken, audioUrl }, report };
  };
}

/** Seconds left, ticking down once `running`. Calls `onEnd` once at zero. */
export function useCountdown(from: number, running: boolean, onEnd: () => void): number {
  const [left, setLeft] = useState(from), end = useRef(onEnd);
  end.current = onEnd;
  useEffect(() => {
    if (!running) return;
    const until = performance.now() + from * 1000;
    setLeft(from);
    const t = setInterval(() => {
      const x = Math.max(0, (until - performance.now()) / 1000);
      setLeft(x);
      if (x <= 0) { clearInterval(t); end.current(); }
    }, 100);
    return () => clearInterval(t);
  }, [running, from]);
  return left;
}

/** When a game changes screen: back to the top, and keyboard focus back to the start of the content. */
export function useScreenTop(screen: string | number): void {
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } window.scrollTo({ top: 0 }); document.getElementById("main")?.focus({ preventScroll: true }); }, [screen]);
}
export function useReducedMotion(): () => boolean {
  return useCallback(() => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches, []);
}
