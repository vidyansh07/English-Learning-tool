"use client";
/**
 * Records a short piece of voice with its pitch, moment by moment, and keeps the sound for playback.
 * No speech-to-text and no network: used by the melody tool and by "hear yourself" on phones, where the
 * microphone cannot be shared between the recogniser and a recording.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { ListenProblem } from "@/lib/speech/listen";
import { canRecord, micProblem, recordingType } from "@/lib/speech/mic";
import "@/lib/speech/tts"; // the voice must know when the microphone opens
import { takeMic } from "@/lib/speech/turns";
import { readFrame, type PitchFrame } from "./pitch";

export interface Voice {
  state: "idle" | "starting" | "recording" | "saving";
  problem: ListenProblem;
  seconds: number;
  level: number;
  /** Raw pitch frames of the running or last recording. */
  frames: PitchFrame[];
  /** The last recording, ready to play. */
  url: string | null;
  start: () => Promise<void>;
  stop: () => void;
  clear: () => void;
}

export function useVoice(maxSeconds = 12): Voice {
  const [state, setState] = useState<Voice["state"]>("idle"), [problem, setProblem] = useState<ListenProblem>(null);
  const [view, setView] = useState({ seconds: 0, level: 0, frames: [] as PitchFrame[] }), [url, setUrl] = useState<string | null>(null);
  const r = useRef({ run: 0, stream: null as MediaStream | null, media: null as MediaRecorder | null, ctx: null as AudioContext | null, raf: 0, limit: 0 as unknown as ReturnType<typeof setTimeout>, url: null as string | null, giveBack: () => {} });

  const release = useCallback(() => {
    const c = r.current;
    cancelAnimationFrame(c.raf); clearTimeout(c.limit);
    c.stream?.getTracks().forEach((t) => t.stop()); c.stream = null;
    void c.ctx?.close().catch(() => {}); c.ctx = null;
    c.giveBack();
  }, []);
  const forget = useCallback(() => { const c = r.current; if (c.url) URL.revokeObjectURL(c.url); c.url = null; setUrl(null); }, []);
  const stop = useCallback(() => {
    const c = r.current, m = c.media;
    if (!m || m.state === "inactive") return;
    setState("saving");
    m.stop(); // onstop finishes the job
  }, []);
  useEffect(() => {
    const c = r.current, hide = () => { if (document.visibilityState === "hidden") stop(); }; // leaving the app closes the microphone and keeps the sound
    document.addEventListener("visibilitychange", hide); window.addEventListener("pagehide", stop);
    return () => { document.removeEventListener("visibilitychange", hide); window.removeEventListener("pagehide", stop); c.run++; c.media = null; release(); if (c.url) URL.revokeObjectURL(c.url); c.url = null; };
  }, [release, stop]);

  const start = useCallback(async () => {
    const c = r.current, run = ++c.run, fail = (p: ListenProblem) => { release(); setProblem(p); setState("idle"); };
    c.media = null; release(); forget();
    c.giveBack = takeMic({ yield: () => { if (c.run !== run) return; if (c.media) stop(); else { c.run++; release(); setState("idle"); } } });
    setProblem(null); setView({ seconds: 0, level: 0, frames: [] }); setState("starting");
    if (!canRecord()) { fail("no-mic"); return; }
    // Safari only opens sound after a tap, so the context is made before the first await.
    let ctx: AudioContext;
    try { ctx = c.ctx = new AudioContext(); void ctx.resume().catch(() => {}); } catch { fail("unsupported"); return; }
    let stream: MediaStream;
    // Echo and noise filters bend the pitch, so they are off here.
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } }); }
    catch (e) { if (c.run === run) fail(micProblem(e)); return; }
    if (c.run !== run) { stream.getTracks().forEach((t) => t.stop()); return; }
    c.stream = stream;
    if (document.visibilityState === "hidden") { fail("interrupted"); return; }
    const type = recordingType(), chunks: Blob[] = [];
    let media: MediaRecorder, analyser: AnalyserNode;
    try {
      media = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      analyser = ctx.createAnalyser(); analyser.fftSize = 2048;
      ctx.createMediaStreamSource(stream).connect(analyser);
      media.start();
    } catch (e) { fail(micProblem(e)); return; }
    c.media = media;
    media.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    const buf = new Float32Array(analyser.fftSize), frames: PitchFrame[] = [], t0 = performance.now(), half = analyser.fftSize / 2 / ctx.sampleRate;
    let shown = 0, lastAt = -1;
    const loop = () => {
      const now = (performance.now() - t0) / 1000;
      if (now - lastAt >= 0.012) {
        analyser.getFloatTimeDomainData(buf);
        const f = readFrame(buf, ctx.sampleRate, Math.max(0, now - half));
        frames.push(f); lastAt = now;
        if (now - shown > 0.06) { shown = now; setView({ seconds: now, level: Math.min(1, f.loud * 7), frames: frames.slice() }); }
      }
      c.raf = requestAnimationFrame(loop);
    };
    media.onstop = () => {
      if (c.run !== run) return; // whoever ended this run has closed the microphone
      const seconds = (performance.now() - t0) / 1000;
      release();
      const blob = new Blob(chunks, { type: media.mimeType || "audio/webm" });
      if (blob.size) { c.url = URL.createObjectURL(blob); setUrl(c.url); }
      setView({ seconds, level: 0, frames: frames.slice() }); setState("idle");
    };
    c.limit = setTimeout(stop, maxSeconds * 1000);
    setState("recording"); loop();
  }, [forget, maxSeconds, release, stop]);

  const clear = useCallback(() => { r.current.run++; r.current.media = null; release(); forget(); setProblem(null); setState("idle"); setView({ seconds: 0, level: 0, frames: [] }); }, [forget, release]);
  return { state, problem, ...view, url, start, stop, clear };
}
