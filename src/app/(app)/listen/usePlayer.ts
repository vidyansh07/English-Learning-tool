"use client";
/** Plays a list of lines: voice, silence for you, voice again. One run at a time; every button starts a new run or stops the current one. */
import { useCallback, useEffect, useRef, useState } from "react";
import { canSpeak, speak, stopSpeaking } from "@/lib/speech/tts";
import { saveNow, useStore } from "@/store/store";
import { holdScreen, MediaButtons, type MediaKeys } from "./keep-awake";
import type { Line } from "./sets";

export type Phase = "idle" | "listen" | "turn" | "again" | "rest" | "done";
export interface PlayerOptions { /** Your turn, as a multiple of the time the line took. */ gap: number; slowAgain: boolean; loop: boolean; /** Minutes of playing before it stops by itself. 0 = off. */ sleep: number; silent: boolean; setTitle: string }
/** Listening practice counts once per set, after a real minute. */
const COUNTS_AFTER = 60_000;
const readingTime = (t: string) => 900 + t.length * 62;

export function usePlayer(lines: Line[], options: PlayerOptions) {
  const [playing, setPlaying] = useState(false), [index, setIndex] = useState(0), [phase, setPhase] = useState<Phase>("idle"), [turnMs, setTurnMs] = useState(0), [noVoice, setNoVoice] = useState(false), [slept, setSlept] = useState(false), [played, setPlayed] = useState(0);
  const o = useRef(options), list = useRef(lines), at = useRef(0), run = useRef(0), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const time = useRef({ total: 0, from: 0, saved: false }), drop = useRef<(() => void) | null>(null), keys = useRef<MediaKeys>({ play() {}, pause() {}, next() {}, previous() {} }), media = useRef<MediaButtons | null>(null);
  o.current = options; list.current = lines;

  const playedMs = useCallback(() => time.current.total + (time.current.from ? Date.now() - time.current.from : 0), []);
  /** Save this set's listening time once. */
  const record = useCallback(() => {
    const ms = playedMs();
    if (time.current.saved || ms < COUNTS_AFTER) return;
    time.current.saved = true;
    useStore.getState().finishGame({ game: "listen", skill: "accent", level: 2, score: 0.8, ms, xp: Math.min(60, 16 + (ms / 60e3) * 4), tag: "game:listen", tagLabel: "Listen and repeat" });
  }, [playedMs]);

  const halt = useCallback((next: Phase) => {
    run.current++;
    clearTimeout(timer.current); stopSpeaking();
    if (time.current.from) { time.current.total += Date.now() - time.current.from; time.current.from = 0; }
    setPlayed(time.current.total);
    drop.current?.(); drop.current = null; media.current?.rest();
    setPlaying(false); setPhase(next);
  }, []);
  const pause = useCallback(() => halt("idle"), [halt]);

  const go = useCallback(async (from: number) => {
    const all = list.current;
    if (!all.length) return;
    const mine = ++run.current, on = () => run.current === mine;
    clearTimeout(timer.current); stopSpeaking();
    const wait = (ms: number) => new Promise<void>((done) => { timer.current = setTimeout(done, ms); });
    setSlept(false); setPlaying(true);
    time.current.from ||= Date.now();
    drop.current ??= holdScreen();
    media.current ??= new MediaButtons(() => keys.current); media.current.start();
    /** Says a line and returns how long it took; without a voice it waits as long as reading takes. */
    const say = async (text: string, rate?: number): Promise<number> => {
      const t0 = Date.now(), quiet = o.current.silent || !canSpeak();
      if (!quiet) { const r = await speak(text, rate ? { rate } : {}); if (!on()) return 0; if (r === "done") { setNoVoice(false); return Math.max(700, Date.now() - t0); } if (r === "stopped") { pause(); return 0; } setNoVoice(true); }
      await wait(Math.max(0, readingTime(text) - (Date.now() - t0)));
      return readingTime(text);
    };
    for (let i = from; on(); i++) {
      if (i >= all.length) { if (!o.current.loop) { record(); halt("done"); return; } i = 0; }
      const line = all[i]!;
      at.current = i; setIndex(i); setPhase("listen");
      media.current.show(line.text, o.current.setTitle);
      const took = await say(line.text);
      if (!on()) return;
      const mineMs = Math.max(1800, took * o.current.gap);
      setTurnMs(mineMs); setPhase("turn");
      await wait(mineMs);
      if (!on()) return;
      setPhase("again");
      await say(line.text, o.current.slowAgain ? Math.max(0.5, useStore.getState().settings.value.rate * 0.72) : undefined);
      if (!on()) return;
      setPhase("rest");
      if (o.current.sleep && playedMs() >= o.current.sleep * 60e3) { setSlept(true); record(); halt("idle"); return; }
      await wait(1000);
    }
  }, [halt, pause, playedMs, record]);

  const play = useCallback(() => void go(at.current >= list.current.length ? 0 : at.current), [go]);
  const jump = useCallback((to: number) => {
    const n = list.current.length;
    if (!n) return;
    const i = (to + n) % n;
    if (run.current && time.current.from) void go(i); else { at.current = i; setIndex(i); setPhase("idle"); }
  }, [go]);
  const next = useCallback(() => jump(at.current + 1), [jump]), previous = useCallback(() => jump(at.current - 1), [jump]);
  /** A new list: save what was played, then start from the top. */
  const reset = useCallback(() => { record(); halt("idle"); time.current = { total: 0, from: 0, saved: false }; at.current = 0; setIndex(0); setPlayed(0); setSlept(false); }, [halt, record]);
  keys.current = { play, pause, next, previous };

  useEffect(() => { if (!playing) return; const t = setInterval(() => setPlayed(playedMs()), 500); return () => clearInterval(t); }, [playing, playedMs]);
  useEffect(() => {
    const leave = () => { record(); saveNow(); };
    window.addEventListener("pagehide", leave);
    return () => { window.removeEventListener("pagehide", leave); record(); halt("idle"); media.current?.close(); media.current = null; };
  }, [halt, record]);
  return { playing, index, phase, turnMs, noVoice, slept, played, play, pause, next, previous, reset, restart: () => { reset(); void go(0); } };
}
export type Player = ReturnType<typeof usePlayer>;
