"use client";
/** The microphone itself: which device this is, why it did not open, and a recording with a loudness meter. */
import type { ListenProblem } from "./ear";

const agent = () => (typeof navigator === "undefined" ? "" : navigator.userAgent);
/** An iPad says it is a Mac, but no Mac has a touch screen. */
export const isAppleTouch = () => /iphone|ipad|ipod/i.test(agent()) || (/macintosh/i.test(agent()) && navigator.maxTouchPoints > 1);
export const isPhone = () => /android/i.test(agent()) || isAppleTouch();
export const canRecord = () => typeof window !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia) && typeof MediaRecorder !== "undefined";

/** Why the browser did not open the microphone. "busy" also covers a microphone key that is switched off on a laptop. */
export function micProblem(e: unknown): Exclude<ListenProblem, null> {
  switch ((e as DOMException | undefined)?.name) {
    case "NotFoundError": case "DevicesNotFoundError": case "OverconstrainedError": return "no-mic";
    case "NotReadableError": case "TrackStartError": case "AbortError": return "busy";
    case "NotSupportedError": return "unsupported";
    default: return "blocked";
  }
}
export async function micPermission(): Promise<PermissionState | "unknown"> {
  try { return (await navigator.permissions.query({ name: "microphone" as PermissionName })).state; } catch { return "unknown"; }
}
export const recordingType = () => ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported(t));

export interface Tape {
  /** Close the microphone and get the recording. */
  stop: () => Promise<Blob | undefined>;
  /** Close the microphone and forget the recording. */
  drop: () => void;
  /** The talk starts now: count pauses from here. */
  mark: () => void;
  /** Silent gaps over a second, or undefined when the meter heard nothing it could trust. */
  pauses: () => number | undefined;
}
export interface TapeEvents { level: (loud: number) => void; /** The device took the microphone away. */ lost: () => void }

/** Open the microphone and record. Whatever goes wrong here, the microphone is closed again. */
export async function openTape({ level, lost }: TapeEvents): Promise<Tape> {
  // Safari only starts an audio context during a tap, so it is made before the first wait.
  let ctx: AudioContext | null = null, stream: MediaStream | null = null, raf = 0, closed = false;
  try { ctx = new AudioContext(); void ctx.resume().catch(() => {}); } catch { /* no meter: recording still works */ }
  const close = () => {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(raf);
    stream?.getTracks().forEach((t) => { t.onended = null; t.stop(); });
    void ctx?.close().catch(() => {});
  };
  const chunks: Blob[] = [];
  let media: MediaRecorder;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    const type = recordingType();
    media = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    media.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    media.start(1000);
    stream.getTracks().forEach((t) => { t.onended = lost; });
  } catch (e) { close(); throw e; }

  let spoke = false, quietSince = 0, pauses = 0;
  if (ctx) try {
    const meter = ctx.createAnalyser(); meter.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(meter);
    const buf = new Float32Array(meter.fftSize);
    let floor = 0.01, shown = 0;
    const loop = () => {
      meter.getFloatTimeDomainData(buf);
      let sum = 0; for (const x of buf) sum += x * x;
      const rms = Math.sqrt(sum / buf.length), now = performance.now();
      floor = Math.min(0.05, rms < floor ? rms * 0.2 + floor * 0.8 : floor * 1.0005);
      if (rms > Math.max(0.012, floor * 2.5)) { if (spoke && quietSince && now - quietSince > 1200) pauses++; quietSince = 0; spoke = true; }
      else if (!quietSince) quietSince = now;
      if (now - shown > 70) { shown = now; level(Math.min(1, rms * 7)); }
      raf = requestAnimationFrame(loop);
    };
    loop();
  } catch { /* no meter: recording still works */ }

  let stopping: Promise<Blob | undefined> | null = null;
  return {
    stop: () => (stopping ??= new Promise((done) => {
      const end = () => { clearTimeout(t); close(); done(chunks.length ? new Blob(chunks, { type: media.mimeType || "audio/webm" }) : undefined); };
      const t = setTimeout(end, 1500);
      if (media.state === "inactive") { end(); return; }
      media.onstop = end;
      try { media.stop(); } catch { end(); }
    })),
    drop: () => { try { media.ondataavailable = null; if (media.state !== "inactive") media.stop(); } catch { /* already stopped */ } close(); },
    mark: () => { spoke = false; quietSince = 0; pauses = 0; },
    pauses: () => (spoke ? pauses : undefined),
  };
}
