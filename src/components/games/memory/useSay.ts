"use client";
/** Reads one or more texts aloud, one after another, and says which text and which letter is playing. */
import { useCallback, useEffect, useRef, useState } from "react";
import { speak, stopSpeaking } from "@/lib/speech/tts";

export interface Say { /** Index of the text that is playing, or -1. */ at: number; /** Position in that text, or -1 when the device does not report it. */ char: number; /** This device could not speak. */ failed: boolean; play: (texts: string[], from?: number, rate?: number) => Promise<boolean>; stop: () => void }

export function useSay(): Say {
  const [at, setAt] = useState(-1), [char, setChar] = useState(-1), [failed, setFailed] = useState(false);
  const run = useRef(0);
  const stop = useCallback(() => { run.current++; stopSpeaking(); setAt(-1); setChar(-1); }, []);
  useEffect(() => () => { run.current++; stopSpeaking(); }, []);
  const play = useCallback(async (texts: string[], from = 0, rate?: number) => {
    const mine = ++run.current;
    setFailed(false);
    for (let i = from; i < texts.length; i++) {
      setAt(i); setChar(-1);
      const r = await speak(texts[i]!, { rate, onWord: (c) => { if (mine === run.current) setChar(c); } });
      if (mine !== run.current) return false;
      if (r !== "done") { setAt(-1); setChar(-1); if (r === "unavailable") setFailed(true); return false; }
    }
    setAt(-1); setChar(-1);
    return true;
  }, []);
  return { at, char, failed, play, stop };
}
