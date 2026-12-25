"use client";
/** Small pieces shared by the exercise views. */
import { useCallback, useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Icon } from "@/components/ui";
import type { ExerciseKind, ExerciseOf } from "@/engine/types";
import { tokens, type WordMark } from "@/engine/text";
import { speak, stopSpeaking } from "@/lib/speech/tts";
import { useSettings } from "@/store/store";
import s from "./exercise.module.css";

export interface ViewProps<K extends ExerciseKind> {
  ex: ExerciseOf<K>;
  /** Hand in the answer. Only the first call counts. */
  commit: (score: number, given?: string) => void;
  /** Drop this question without a score (no sound, no microphone). */
  skip: () => void;
  /** The answer is in: freeze the inputs and mark them. */
  locked: boolean;
}
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
/** "–" means "no article"; a dash alone is hard to read and to hear. */
export const showOption = (o: string) => (o === "–" ? "nothing" : o);

/* ---------- A calm first moment ---------- */
/** The second half of a double tap lands on whatever has just appeared under the finger. New questions and end screens ignore input for this long. */
export const SETTLE_MS = 450;
export function Settle({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // A question inside a sheet can be shorter than the last one: then the second tap lands beside the sheet and would close it.
    const beside = (e: MouseEvent) => { if (e.target instanceof HTMLDialogElement) e.stopPropagation(); };
    const calm = () => window.removeEventListener("click", beside, true);
    window.addEventListener("click", beside, true);
    const t = setTimeout(() => { calm(); setReady(true); }, SETTLE_MS);
    return () => { calm(); clearTimeout(t); };
  }, []);
  // The style stops fingers and mice; the handler stops a second Enter on a button that already has the focus.
  return <div className={cx(s.settle, !ready && s.settling)} onClickCapture={ready ? undefined : (e) => { e.preventDefault(); e.stopPropagation(); }}>{children}</div>;
}

export const inField = (e: KeyboardEvent) => e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
/** Keyboard shortcuts for the question on screen. Quiet while a dialog is open and in the first moment (see Settle). */
export function useKeys(handler: (e: KeyboardEvent) => void, on = true): void {
  const h = useRef(handler), born = useRef(0);
  h.current = handler;
  useEffect(() => { born.current = performance.now(); }, []);
  useEffect(() => {
    if (!on) return;
    const f = (e: KeyboardEvent) => { if (!e.repeat && !e.defaultPrevented && !e.metaKey && !e.ctrlKey && !e.altKey && performance.now() - born.current > SETTLE_MS && !document.querySelector("dialog[open]")) h.current(e); };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [on]);
}
/** Keys 1–9 press the matching option. */
export function useNumberKeys(count: number, press: (i: number) => void, on: boolean): void {
  useKeys((e) => { const n = Number(e.key); if (!inField(e) && n >= 1 && n <= count) { e.preventDefault(); press(n - 1); } }, on);
}

export type KeyState = "idle" | "picked" | "right" | "wrong" | "missed" | "dim";
const SAYS: Partial<Record<KeyState, string>> = { right: "right answer", wrong: "your answer, not right", missed: "also right" };
export function Key({ n, state = "idle", shape, children, className, ...rest }: { n?: number; state?: KeyState; shape?: "row" | "line"; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={cx(s.key, shape && s.row, shape === "line" && s.line, state !== "idle" && s[state], className)} {...rest}>
      {n !== undefined && <span className={s.n} aria-hidden="true">{n}</span>}
      <span>{children}</span>
      {(state === "right" || state === "wrong") && <span className={s.flag}><Icon name={state === "right" ? "check" : "x"} size={20} /></span>}
      {SAYS[state] && <span className="sr">, {SAYS[state]}</span>}
    </button>
  );
}

/** A sentence with one gap that fills as you answer. */
export function Gap({ value, answer, locked, right, active }: { value: string | null; answer: string; locked: boolean; right: boolean; active?: boolean }) {
  const word = (w: string) => (w === "–" ? <span className={s.nothing}>nothing</span> : w);
  if (locked) return right
    ? <span className={cx(s.gap, s.gapRight, s.gapFull)}><ins>{word(value ?? answer)}</ins></span>
    : <span className={cx(s.gap, s.gapWrong, s.gapFull)}>{value && <del>{word(value)}</del>}<ins>{word(answer)}</ins></span>;
  return <span className={cx(s.gap, (value || active) && s.gapOn, value && s.gapFull)}>{value ? word(value) : <><span aria-hidden="true">&nbsp;</span><span className="sr">gap</span></>}</span>;
}

/* ---------- Sound ---------- */
const nobodyTouchedYet = () => typeof navigator !== "undefined" && navigator.userActivation?.hasBeenActive === false;
export type VoiceState = "idle" | "playing" | "blocked" | "none";
/**
 * Play a text, once by itself if `auto`. "blocked" = the browser waits for a first tap;
 * "none" = this device has no voice, so the question cannot be asked fairly.
 */
export function useVoice(text: string, auto: boolean): { state: VoiceState; play: (slow?: boolean) => void } {
  const { rate } = useSettings();
  const [state, setState] = useState<VoiceState>("idle");
  const run = useRef(0);
  const play = useCallback((slow = false) => {
    const mine = ++run.current;
    setState("playing");
    void speak(text, slow ? { rate: Math.max(0.5, rate * 0.65) } : {}).then((r) => {
      if (run.current === mine) setState(r === "unavailable" ? (nobodyTouchedYet() ? "blocked" : "none") : "idle");
    });
  }, [text, rate]);
  const first = useRef(play);
  first.current = play;
  useEffect(() => {
    const t = auto ? setTimeout(() => first.current(), 260) : undefined;
    return () => { clearTimeout(t); run.current++; stopSpeaking(); };
  }, [auto, text]);
  return { state, play };
}
export const Waves = () => <span className={s.waves} aria-hidden="true"><i /><i /><i /><i /><i /></span>;
export function PlayBig({ state, onPlay }: { state: VoiceState; onPlay: (slow?: boolean) => void }) {
  return <button type="button" className={s.playBig} aria-label="Play it again" onClick={() => onPlay()}>{state === "playing" ? <Waves /> : <Icon name="volume" size={52} />}</button>;
}

/* ---------- Words that came through ---------- */
interface Piece { text: string; status: WordMark["status"]; heard?: string }
/** Put the word marks back on the original sentence, so "$1,450" and "I'm" stay readable. */
export function alignMarks(text: string, marks: WordMark[]): Piece[] {
  // "per cent" counts as one word when it is matched, so it has to stay one piece here.
  const pieces = text.replace(/\bper cent\b/gi, (m) => m.replace(" ", "_")).split(/\s+/).filter(Boolean).map((p) => p.replace("_", " ")), sizes = pieces.map((p) => tokens(p).length);
  if (sizes.reduce((a, b) => a + b, 0) !== marks.length) return marks.map((m) => ({ text: m.word, status: m.status, heard: m.heard }));
  let at = 0;
  return pieces.map((p, i) => {
    const mine = marks.slice(at, (at += sizes[i]!));
    const worst = mine.find((m) => m.status === "missing") ?? mine.find((m) => m.status === "close");
    return { text: p, status: worst?.status ?? "ok", heard: worst?.heard };
  });
}
const M = { ok: "mOk", close: "mClose", missing: "mMiss" } as const;
export function MarkedText({ text, marks, className }: { text: string; marks: WordMark[]; className?: string }) {
  return <p className={cx(s.marks, className)}>{alignMarks(text, marks).map((p, i) => <span key={i}><span className={s[M[p.status]]}>{p.text}</span>{p.status !== "ok" && <span className="sr"> ({p.heard ? `heard as ${p.heard}` : "missing"})</span>} </span>)}</p>;
}
/** Explains only the lines that are on screen. */
export function Legend({ marks, close, missing }: { marks: WordMark[]; close: string; missing: string }) {
  const has = (x: WordMark["status"]) => marks.some((m) => m.status === x);
  return <p className={s.legend}>{has("close") && <span><span className={s.mClose}>Wavy</span> {close}</span>}{has("missing") && <span><span className={s.mMiss}>Straight</span> {missing}</span>}</p>;
}
