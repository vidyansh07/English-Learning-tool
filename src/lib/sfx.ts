"use client";
/** Tiny synthesised sounds, so there are no audio files to download. */
import { useStore } from "@/store/store";

let ctx: AudioContext | null = null;
type Note = [freq: number, at: number, len: number, type?: OscillatorType];
const TUNES: Record<string, Note[]> = {
  right: [[660, 0, 0.09], [990, 0.08, 0.16]],
  wrong: [[220, 0, 0.14, "triangle"], [185, 0.12, 0.2, "triangle"]],
  combo: [[660, 0, 0.07], [880, 0.07, 0.07], [1174, 0.14, 0.2]],
  win: [[523, 0, 0.12], [659, 0.11, 0.12], [784, 0.22, 0.12], [1046, 0.33, 0.34]],
  lose: [[392, 0, 0.16, "triangle"], [330, 0.16, 0.16, "triangle"], [262, 0.32, 0.34, "triangle"]],
  tap: [[520, 0, 0.04]],
  tick: [[1200, 0, 0.03, "square"]],
};
export type Sound = "right" | "wrong" | "combo" | "win" | "lose" | "tap" | "tick";
export function playSound(name: Sound): void {
  if (!useStore.getState().settings.value.sounds || typeof AudioContext === "undefined") return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    const t0 = ctx.currentTime + 0.01;
    for (const [f, at, len, type = "sine"] of TUNES[name]!) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0, t0 + at);
      g.gain.linearRampToValueAtTime(type === "square" ? 0.03 : 0.12, t0 + at + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + len);
      o.connect(g).connect(ctx.destination);
      o.start(t0 + at); o.stop(t0 + at + len + 0.02);
    }
  } catch { /* sound is a bonus */ }
}
/** A short buzz on phones that support it. */
export function buzz(ms: number | number[] = 12): void { try { if (useStore.getState().settings.value.sounds) navigator.vibrate?.(ms); } catch { /* not supported */ } }
