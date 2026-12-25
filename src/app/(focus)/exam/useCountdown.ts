"use client";
import { useEffect, useRef, useState } from "react";
/** Seconds left. Uses the clock, so it stays right when the phone slows the page down. Calls `onEnd` once. */
export function useCountdown(seconds: number, running: boolean, onEnd: () => void): number {
  const [left, setLeft] = useState(seconds), end = useRef(onEnd);
  end.current = onEnd;
  useEffect(() => {
    setLeft(seconds);
    if (!running) return;
    const until = performance.now() + seconds * 1000;
    const t = setInterval(() => {
      const now = Math.max(0, (until - performance.now()) / 1000);
      setLeft(now);
      if (now <= 0) { clearInterval(t); end.current(); }
    }, 200);
    return () => clearInterval(t);
  }, [seconds, running]);
  return left;
}
