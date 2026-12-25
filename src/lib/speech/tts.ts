"use client";
/** Text to speech with the best Australian voice this device has. */
import { useEffect, useState } from "react";
import { useStore } from "@/store/store";
import { isAppleTouch } from "./mic";
import { micIsOn, onMicOpen, voiceMaySpeak } from "./turns";

export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;

/** Higher = better for this learner: Australian first, then British, then any English. */
function rankVoice(v: SpeechSynthesisVoice): number {
  const lang = v.lang.replace("_", "-").toLowerCase();
  let r = lang === "en-au" ? 100 : lang === "en-nz" ? 60 : lang === "en-gb" ? 50 : lang.startsWith("en") ? 30 : -1;
  if (r > 0 && /natural|neural|premium|enhanced|google|siri/i.test(v.name)) r += 15;
  if (r > 0 && /compact|espeak|novelty|whisper|bells|zarvox|albert|bad news/i.test(v.name)) r -= 40;
  return r;
}
export function englishVoices(): SpeechSynthesisVoice[] {
  if (!canSpeak()) return [];
  return speechSynthesis.getVoices().filter((v) => rankVoice(v) >= 0 || /^en/i.test(v.lang)).sort((a, b) => rankVoice(b) - rankVoice(a));
}
export function useVoices(): SpeechSynthesisVoice[] {
  const [voices, set] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    if (!canSpeak()) return;
    const load = () => set(englishVoices());
    load();
    speechSynthesis.addEventListener?.("voiceschanged", load);
    return () => speechSynthesis.removeEventListener?.("voiceschanged", load);
  }, []);
  return voices;
}

export interface SpeakOptions { rate?: number; voice?: string | null; /** Character position in the text you passed in. */ onWord?: (charIndex: number) => void }

export interface Chunk { text: string; at: number; /** Silence after this chunk, in ms. */ gap: number }
/**
 * Split into sentences. Chrome goes silent after about 15 seconds of one utterance, and scripts
 * need a real pause where the other person would answer (a blank line).
 */
export function chunksOf(text: string): Chunk[] {
  const out: Chunk[] = [];
  for (const block of text.matchAll(/[^\n]+/g)) {
    if (/^\s*Subject:/i.test(block[0])) continue;
    const after = text.slice(block.index + block[0].length);
    for (const m of block[0].matchAll(/[^.!?]+(?:[.!?]+(?=\s|$)|[.!?]+(?=\S)[^.!?]*)*[.!?]*["')]*|[.!?]+/g)) {
      if (/[\p{L}\p{N}]/u.test(m[0])) out.push({ text: m[0], at: block.index + m.index, gap: 60 });
    }
    if (out.length) out[out.length - 1]!.gap = /^\n\s*\n/.test(after) ? 650 : after ? 260 : 0;
  }
  // Join very short sentences so the voice does not sound chopped.
  return out.reduce<Chunk[]>((list, c) => { const p = list.at(-1); if (p && p.gap === 60 && p.text.length + c.text.length < 170 && p.at + p.text.length === c.at) { p.text += c.text; p.gap = c.gap; } else list.push({ ...c }); return list; }, []);
}

/** What the voice engine is asked to say, and for each of its letters the place in the original text. */
export function spokenForm(text: string): { say: string; at: number[] } {
  let say = "";
  const at: number[] = [];
  const put = (t: string, from: number) => { for (let i = 0; i < t.length; i++) at.push(from); say += t; };
  for (const m of text.matchAll(/\bNDIS\b|\bSaaS\b|\s+|[^\s]/g)) {
    if (m[0] === "NDIS") put("N D I S", m.index);
    else if (m[0] === "SaaS") put("sass", m.index);
    else if (m[0].trim()) put(m[0], m.index);
    else if (say) put(" ", m.index);
  }
  if (say.endsWith(" ")) { say = say.slice(0, -1); at.pop(); }
  return { say, at };
}

type VoiceLike = Pick<SpeechSynthesisVoice, "voiceURI" | "localService">;
/** `voices` best first. Without internet, or after an online voice failed, only voices on the device can speak. */
export function chooseVoice<V extends VoiceLike>(voices: V[], wanted: string | null | undefined, online: boolean): V | undefined {
  const local = voices.filter((v) => v.localService), usable = online || !local.length ? voices : local;
  return usable.find((v) => v.voiceURI === wanted) ?? usable[0];
}
/** Online voices failed at this time. For two minutes the voices on the device speak instead. */
let onlineFailedAt = -Infinity;
const onlineVoicesWork = () => navigator.onLine !== false && performance.now() - onlineFailedAt > 120_000;

type Said = "done" | "stopped" | "unavailable";
let current = 0;
/** Speak and resolve when finished, stopped or not possible. Never rejects. While the microphone is on it answers "stopped". */
export async function speak(text: string, opts: SpeakOptions = {}): Promise<Said> {
  if (!canSpeak()) return "unavailable";
  if (!voiceMaySpeak()) return "stopped";
  stopSpeaking();
  const mine = current;
  let said = false;
  for (const c of chunksOf(text.replace(/\*\*/g, "  "))) {
    const r = await say(c, opts, mine);
    if (r === "unavailable" && said) return "done";
    if (r !== "done") return r;
    said = true;
    if (c.gap) await new Promise((f) => setTimeout(f, c.gap));
    if (mine !== current) return "stopped";
  }
  return "done";
}
async function say(chunk: Chunk, opts: SpeakOptions, mine: number): Promise<Said> {
  const voices = englishVoices(), voice = chooseVoice(voices, opts.voice ?? useStore.getState().settings.value.voice, onlineVoicesWork());
  const r = await utter(chunk, voice, opts, mine, voice?.localService === false && voices.some((v) => v.localService));
  if (r === "refused") return "unavailable";
  // Ask for the list again: Chrome often has it only after the first try.
  const spare = r === "unavailable" && !voice?.localService ? englishVoices().find((v) => v.localService) : undefined;
  if (!spare) return r;
  // Online voices need the internet. The voice on the device does not.
  onlineFailedAt = performance.now();
  const again = await utter(chunk, spare, opts, mine, false);
  return again === "refused" ? "unavailable" : again;
}
/** One piece of text with one voice. "refused" = the browser wants a tap first, so another voice would not help. */
function utter(chunk: Chunk, voice: SpeechSynthesisVoice | undefined, opts: SpeakOptions, mine: number, hasSpare: boolean): Promise<Said | "refused"> {
  return new Promise((resolve) => {
    const { say: words, at } = spokenForm(chunk.text), u = new SpeechSynthesisUtterance(words);
    if (voice) u.voice = voice;
    u.lang = voice?.lang ?? "en-AU";
    u.rate = opts.rate ?? useStore.getState().settings.value.rate;
    let settled = false, began = false;
    const end = (r: Said | "refused") => { if (settled) return; settled = true; clearInterval(watch); clearTimeout(limit); clearTimeout(noStart); clearTimeout(stalled); resolve(mine === current ? r : "stopped"); };
    /** The engine still holds this text: take it back, so it does not speak later. */
    const giveUp = () => { end("unavailable"); if (mine === current) speechSynthesis.cancel(); };
    u.onstart = () => { began = true; };
    u.onend = () => end("done");
    u.onerror = (e) => end(e.error === "canceled" || e.error === "interrupted" ? "stopped" : e.error === "not-allowed" ? "refused" : "unavailable");
    u.onboundary = (e) => { began = true; if (opts.onWord && (e.name === "word" || !e.name)) opts.onWord(chunk.at + (at[e.charIndex] ?? at.at(-1) ?? 0)); };
    // Some devices never report the end, or never start: do not leave the screen waiting.
    const watch = setInterval(() => { if (mine !== current) end("stopped"); }, 120);
    const limit = setTimeout(() => end("done"), 3500 + (chunk.text.length * 130) / u.rate);
    const noStart = setTimeout(() => { if (!began && !speechSynthesis.speaking && !speechSynthesis.pending) end("unavailable"); }, 2500);
    // On a weak connection an online voice can wait for ever.
    const stalled = hasSpare ? setTimeout(() => { if (!began) giveUp(); }, 3000) : undefined;
    speechSynthesis.speak(u);
  });
}

let clip: { sound: HTMLAudioElement; end: (r: Said) => void } | null = null;
/** Play a recording of the learner. The same rules as the voice: one sound at a time, and none while the microphone is on. */
export function playClip(url: string): Promise<Said> {
  if (!voiceMaySpeak()) return Promise.resolve("stopped");
  stopSpeaking();
  return new Promise((resolve) => {
    const sound = new Audio(url), mine = { sound, end: (r: Said) => { if (clip === mine) clip = null; sound.onended = sound.onerror = null; sound.pause(); resolve(r); } };
    clip = mine;
    sound.onended = () => mine.end("done"); sound.onerror = () => mine.end("unavailable");
    sound.play().catch(() => mine.end("unavailable"));
  });
}
/** Stop the voice and any recording that plays. */
export function stopSpeaking(): void { current++; clip?.end("stopped"); if (canSpeak()) speechSynthesis.cancel(); }
onMicOpen(stopSpeaking);

/**
 * iPhones and iPads stay silent, without an error, until the voice has been used once during a tap. A live client
 * answers seconds after the tap, when it is too late. So the first tap in the app speaks one silent space.
 */
function wakeVoiceOnTap(): void {
  if (typeof window === "undefined" || !canSpeak() || !isAppleTouch()) return;
  const off = () => { window.removeEventListener("click", wake); window.removeEventListener("keydown", wake); };
  // Runs last, so a tap that already speaks is left alone.
  const wake = () => {
    if (speechSynthesis.speaking || speechSynthesis.pending) return off();
    if (micIsOn() || useStore.getState().settings.value.noAudio) return; // the next tap will do
    off();
    const u = new SpeechSynthesisUtterance(" ");
    u.volume = 0;
    speechSynthesis.speak(u);
  };
  window.addEventListener("click", wake); window.addEventListener("keydown", wake);
}
wakeVoiceOnTap();
