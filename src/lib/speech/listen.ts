"use client";
/**
 * Speech to text, in this order:
 *  1. the browser's own recogniser (free, live words), set to Australian English;
 *  2. a recording sent to Whisper through our server, when the browser has none, or its service is off, and AI is connected;
 *  3. typing.
 * On laptops a parallel recording lets the learner hear themselves and lets us count long pauses.
 * The rules of a turn are in ear.ts; the voice and the microphone take turns in turns.ts.
 */
import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from "react";
import { transcribe } from "@/lib/ai";
import { Ear, type EarEnv, type EarView, type Heard, type ListenProblem, type RecogniserClass } from "./ear";
import { canRecord, isAppleTouch, isPhone, micPermission, openTape } from "./mic";
import "./tts"; // the voice must know when the microphone opens

export { canRecord };
export type { Heard, ListenProblem, ListenState } from "./ear";

const recogniserClass = (): RecogniserClass | undefined => { const w = window as unknown as Record<string, RecogniserClass | undefined>; return w.SpeechRecognition ?? w.webkitSpeechRecognition; };
export const hasLiveRecognition = () => typeof window !== "undefined" && Boolean(recogniserClass());

export interface Listener extends EarView {
  start: () => Promise<void>;
  /** Stop and get the result. */
  stop: () => Promise<Heard>;
  cancel: () => void;
  /** Hand over what was kept after a problem: the words, or the recording, which is sent again. `asIs` sends nothing. */
  reuse: (asIs?: boolean) => Promise<Heard>;
  /** Go on after an interruption. The words and the time so far stay. */
  resume: () => Promise<void>;
  /** For a stop button: true just after the microphone opened, when the tap is the second half of a double tap. */
  tooSoon: () => boolean;
}

const links = new WeakMap<Ear, string[]>();
function newEar(): Ear {
  const urls: string[] = [];
  const env: EarEnv = {
    recogniser: recogniserClass, canRecord, phone: isPhone, appleTouch: isAppleTouch, openTape, permission: micPermission, transcribe,
    hidden: () => document.visibilityState === "hidden", online: () => navigator.onLine !== false,
    link: (audio) => { const url = URL.createObjectURL(audio); urls.push(url); return url; },
  };
  const ear = new Ear(env);
  links.set(ear, urls);
  return ear;
}

/**
 * @param opts.aiReady  AI is connected, so Whisper can be used.
 * @param opts.record   Keep a recording too. On phones the microphone cannot always be shared
 *                      between the recogniser and a recording, so there we only record when asked to use Whisper.
 */
export function useListen({ aiReady, record, preferWhisper }: { aiReady?: boolean; record?: boolean; preferWhisper?: boolean } = {}): Listener {
  const [ear] = useState(newEar), view = useSyncExternalStore(ear.subscribe, ear.view, ear.view);
  useLayoutEffect(() => ear.configure({ aiReady, record, preferWhisper }), [ear, aiReady, record, preferWhisper]);
  useEffect(() => {
    const hide = () => { if (document.visibilityState === "hidden") ear.leave(); };
    document.addEventListener("visibilitychange", hide); window.addEventListener("pagehide", ear.leave);
    return () => {
      document.removeEventListener("visibilitychange", hide); window.removeEventListener("pagehide", ear.leave);
      ear.cancel();
      links.get(ear)?.splice(0).forEach((u) => URL.revokeObjectURL(u));
    };
  }, [ear]);
  return { ...view, start: ear.start, stop: ear.stop, cancel: ear.cancel, reuse: ear.reuse, resume: ear.resume, tooSoon: ear.tooSoon };
}

export const PROBLEM_TEXT: Record<Exclude<ListenProblem, null>, string> = {
  blocked: "Kooka may not use the microphone yet. Tap the mic and choose Allow. If no question appears, allow the microphone for this site in your browser settings.",
  "no-mic": "No microphone found. Plug one in, or type your answer.",
  busy: "The microphone did not open. Another app may be using it, or it is switched off. End other calls, then try again.",
  unsupported: "This browser cannot turn speech into text. Use Chrome, Edge or Safari, connect AI in Settings, or type your answer.",
  network: "Speech recognition needs the internet. Check your connection, or type your answer.",
  dictation: "Speech-to-text is off on this device. Open the Settings app, tap General, then Keyboard, and turn on Dictation. If Kooka opened from your Home Screen, try it in Safari too.",
  service: "Speech-to-text is off in this browser. On a Mac, turn on Dictation in System Settings, Keyboard. Or use Chrome or Edge, or type your answer.",
  interrupted: "The microphone stopped because you left this page or another app needed it. Tap the mic to start again.",
  "no-speech": "I did not hear any words. Move closer to the microphone and try again.",
  "transcribe-failed": "The recording could not be turned into text. Try again, or type your answer.",
};
/** The same problems when words or a recording were saved: first the good news, then what happened. */
export function problemText({ problem, kept }: Pick<EarView, "problem" | "kept">): string {
  if (!problem) return "";
  if (!kept) return PROBLEM_TEXT[problem];
  const safe = kept === "words" ? "Your words are safe." : "Your recording is safe.";
  if (problem === "transcribe-failed") return `${safe} I could not turn it into text this time. Check your internet, then send it again.`;
  if (problem === "network") return `${safe} I stopped listening because the internet dropped out.`;
  if (problem === "interrupted") return `${safe} I stopped listening because you left the page or another app needed the microphone.`;
  return `${safe} ${PROBLEM_TEXT[problem]}`;
}
