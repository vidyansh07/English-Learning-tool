"use client";
/** Everything that keeps a hands-free run going: the screen stays on, and headset and lock-screen buttons work where the device allows it. */

interface Lock { release: () => Promise<void>; released?: boolean }
type LockApi = { request: (type: "screen") => Promise<Lock> };
const api = () => (navigator as unknown as { wakeLock?: LockApi }).wakeLock;
export const canStayAwake = () => typeof navigator !== "undefined" && Boolean(api());

/** Holds the screen on. The browser drops the lock when the page is hidden, so it is asked for again on return. */
export function holdScreen(): () => void {
  let lock: Lock | null = null, wanted = true;
  const ask = () => { if (wanted && document.visibilityState === "visible" && (!lock || lock.released)) api()?.request("screen").then((l) => { if (wanted) lock = l; else void l.release(); }, () => { /* low battery or not allowed */ }); };
  ask();
  document.addEventListener("visibilitychange", ask);
  return () => { wanted = false; document.removeEventListener("visibilitychange", ask); void lock?.release().catch(() => {}); lock = null; };
}

/** Ten seconds of silence. Browsers show media buttons only while a real audio element plays; the voice alone does not count. */
function silence(): string {
  const rate = 8000, n = rate * 10, b = new DataView(new ArrayBuffer(44 + n)), put = (at: number, t: string) => [...t].forEach((c, i) => b.setUint8(at + i, c.charCodeAt(0)));
  put(0, "RIFF"); b.setUint32(4, 36 + n, true); put(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, rate, true); b.setUint32(28, rate, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); put(36, "data"); b.setUint32(40, n, true);
  new Uint8Array(b.buffer, 44).fill(128);
  return URL.createObjectURL(new Blob([b.buffer], { type: "audio/wav" }));
}
export interface MediaKeys { play: () => void; pause: () => void; next: () => void; previous: () => void }
export class MediaButtons {
  private audio: HTMLAudioElement | null = null;
  private url = "";
  constructor(private keys: () => MediaKeys) {}
  /** Call from a tap: phones only start audio then. */
  start(): void {
    try {
      if (!this.audio) { this.url = silence(); this.audio = new Audio(this.url); this.audio.loop = true; }
      void this.audio.play().catch(() => { /* buttons on screen still work */ });
      if (!("mediaSession" in navigator)) return;
      const on = (name: MediaSessionAction, f: () => void) => { try { navigator.mediaSession.setActionHandler(name, f); } catch { /* not every browser knows every button */ } };
      on("play", () => this.keys().play()); on("pause", () => this.keys().pause()); on("stop", () => this.keys().pause()); on("nexttrack", () => this.keys().next()); on("previoustrack", () => this.keys().previous());
      navigator.mediaSession.playbackState = "playing";
    } catch { /* a bonus, never a blocker */ }
  }
  show(title: string, set: string): void {
    try { if ("mediaSession" in navigator && typeof MediaMetadata !== "undefined") navigator.mediaSession.metadata = new MediaMetadata({ title, artist: set, album: "Kooka: listen and repeat", artwork: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" }] }); } catch { /* ignore */ }
  }
  rest(): void { this.audio?.pause(); try { if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "paused"; } catch { /* ignore */ } }
  close(): void {
    this.audio?.pause(); this.audio = null;
    if (this.url) URL.revokeObjectURL(this.url);
    this.url = "";
    if (!("mediaSession" in navigator)) return;
    try { for (const a of ["play", "pause", "stop", "nexttrack", "previoustrack"] as const) navigator.mediaSession.setActionHandler(a, null); navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = "none"; } catch { /* ignore */ }
  }
}
