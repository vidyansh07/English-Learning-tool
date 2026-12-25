/**
 * Pitch of a voice, from raw samples. Pure functions, no browser needed, so they can be tested
 * with made-up tones. Method: YIN (difference function, normalised, first clear dip).
 */
export const MIN_HZ = 70;
export const MAX_HZ = 400;

/** One moment of a recording. `hz` is null when there is no clear voice (silence, breath, s, f, t…). */
export interface PitchFrame { t: number; hz: number | null; loud: number }
export interface Pitch { hz: number; /** 0–1: how regular the wave is. A clear vowel is above 0.85. */ clarity: number }
export const CLEAR = 0.8;

export function loudness(buf: ArrayLike<number>): number {
  let sum = 0, mean = 0;
  for (let i = 0; i < buf.length; i++) mean += buf[i]!;
  mean /= buf.length || 1;
  for (let i = 0; i < buf.length; i++) sum += (buf[i]! - mean) ** 2;
  return Math.sqrt(sum / (buf.length || 1));
}

/** Voices need no more than ~16 kHz here. Fewer samples keeps slow phones smooth. */
function thin(buf: ArrayLike<number>, by: number): Float32Array {
  const out = new Float32Array(Math.floor(buf.length / by));
  for (let i = 0; i < out.length; i++) { let s = 0; for (let k = 0; k < by; k++) s += buf[i * by + k]!; out[i] = s / by; }
  return out;
}

/** The pitch of a short piece of sound (about 40 ms), or null when it is not a voice in range. */
export function detectPitch(raw: ArrayLike<number>, rawRate: number, min = MIN_HZ, max = MAX_HZ): Pitch | null {
  const by = Math.max(1, Math.floor(rawRate / 16000)), x = thin(raw, by), rate = rawRate / by;
  const longest = Math.ceil(rate / min) + 1, shortest = Math.max(2, Math.floor(rate / max) - 1), span = x.length - longest - 1;
  if (span < longest * 0.6) return null; // too short to hold a low voice
  const d = new Float32Array(longest + 2);
  let running = 0, best = -1, lowest = Infinity;
  for (let lag = 1; lag <= longest + 1; lag++) {
    let sum = 0;
    for (let i = 0; i < span; i++) { const diff = x[i]! - x[i + lag]!; sum += diff * diff; }
    running += sum;
    d[lag] = running > 0 ? (sum * lag) / running : 1;
  }
  for (let lag = shortest; lag <= longest; lag++) {
    if (d[lag]! < 0.15) { while (lag < longest && d[lag + 1]! < d[lag]!) lag++; best = lag; break; }
    if (d[lag]! < lowest) { lowest = d[lag]!; best = lag; }
  }
  if (best < 0) return null;
  // Fit a curve through the three points around the dip: finer than one sample.
  const a = d[best - 1]!, b = d[best]!, c = d[best + 1]!, bend = a - 2 * b + c;
  const lag = bend > 0 ? best + Math.max(-0.5, Math.min(0.5, (a - c) / (2 * bend))) : best;
  const hz = rate / lag, clarity = 1 - Math.min(1, Math.max(0, b));
  return hz >= min * 0.97 && hz <= max * 1.03 ? { hz, clarity } : null;
}

/** Read one moment: pitch only when it is clear enough to trust. */
export function readFrame(buf: ArrayLike<number>, rate: number, t: number): PitchFrame {
  const loud = loudness(buf);
  const p = loud > 0.004 ? detectPitch(buf, rate) : null;
  return { t, loud, hz: p && p.clarity >= CLEAR ? p.hz : null };
}
/** Read a whole recording. */
export function trackOf(samples: Float32Array, rate: number, step = 0.01, size = 0.045): PitchFrame[] {
  const out: PitchFrame[] = [], n = Math.round(size * rate), hop = Math.round(step * rate);
  for (let i = 0; i + n <= samples.length; i += hop) out.push(readFrame(samples.subarray(i, i + n), rate, (i + n / 2) / rate));
  return out;
}

const middle = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)]! : 0; };
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
/** Distance in semitones (piano steps). Ears hear steps, not hertz. */
export const steps = (hz: number, from: number) => 12 * Math.log2(hz / from);

/** Stretches of voice. A gap longer than `gap` seconds starts a new one. */
export function runs(track: PitchFrame[], gap = 0.06): PitchFrame[][] {
  const out: PitchFrame[][] = [];
  let last: PitchFrame | null = null;
  for (const f of track) {
    if (f.hz === null) continue;
    if (!last || f.t - last.t > gap) out.push([]);
    out.at(-1)!.push(f);
    last = f;
  }
  return out;
}

/** Remove background noise, single stray points and octave jumps, then smooth the line. */
export function cleanTrack(track: PitchFrame[]): PitchFrame[] {
  const voiced = track.filter((f) => f.hz !== null);
  if (!voiced.length) return track;
  const loudest = [...voiced].sort((a, b) => b.loud - a.loud)[Math.floor(voiced.length * 0.05)]!.loud;
  const gate = Math.max(0.005, loudest * 0.07), home = middle(voiced.map((f) => f.hz!));
  const recent: number[] = [];
  const steady = track.map((f): PitchFrame => {
    if (f.hz === null) return f;
    if (f.loud < gate) return { ...f, hz: null };
    const near = recent.length >= 3 ? middle(recent.slice(-5)) : home;
    let hz = f.hz;
    // Pitch trackers sometimes report half or double the real pitch.
    if (Math.abs(steps(hz * 2, near)) < 4 && Math.abs(steps(hz, near)) > 8) hz *= 2;
    else if (Math.abs(steps(hz / 2, near)) < 4 && Math.abs(steps(hz, near)) > 8) hz /= 2;
    if (Math.abs(steps(hz, home)) > 14) return { ...f, hz: null };
    recent.push(hz);
    return { ...f, hz };
  });
  const smooth = new Map<PitchFrame, number>();
  for (const run of runs(steady)) {
    if (run.length < 3 || run.at(-1)!.t - run[0]!.t < 0.03) continue; // too short to be a vowel
    const med = run.map((_, i) => middle(run.slice(Math.max(0, i - 2), i + 3).map((f) => f.hz!)));
    run.forEach((f, i) => smooth.set(f, mean(med.slice(Math.max(0, i - 2), i + 3))));
  }
  return steady.map((f) => ({ ...f, hz: smooth.get(f) ?? null }));
}

export type Move = "up" | "down" | "flat" | "unclear";
export interface Ending { move: Move; /** Change in semitones over the last part. */ by: number; from: number; to: number }

/** Did the voice go up or down at the end? Looks at the last half second of voice in a cleaned track. */
export function endOf(track: PitchFrame[], part = 0.5): Ending {
  const voiced = track.filter((f) => f.hz !== null), none: Ending = { move: "unclear", by: 0, from: 0, to: 0 };
  if (voiced.length < 8) return none;
  const end = voiced.at(-1)!.t, last = voiced.filter((f) => f.t >= end - part), start = last[0]!.t;
  if (last.length < 5 || end - start < 0.1) return none;
  const home = middle(voiced.map((f) => f.hz!)), y = last.map((f) => steps(f.hz!, home)), x = last.map((f) => f.t);
  const mx = mean(x), my = mean(y);
  const slope = x.reduce((s, v, i) => s + (v - mx) * (y[i]! - my), 0) / x.reduce((s, v) => s + (v - mx) ** 2, 0);
  const by = slope * (end - start), rest = mean(y.slice(-Math.max(3, Math.floor(y.length / 4))));
  // A voice that already dropped and stays low is still a fall, even if its last bit is level.
  const move: Move = by >= 1.4 ? "up" : by <= -1.4 ? "down" : rest <= -2.2 ? "down" : rest >= 2.2 ? "up" : "flat";
  return { move, by, from: start, to: end };
}

/** Groups of words split by short silences, with the move at the end of each: for lists. */
export function groupMoves(track: PitchFrame[], pause = 0.16): Move[] {
  return runs(track, pause).filter((g) => g.length >= 8).map((g) => endOf(g, 0.3).move);
}
/** Seconds with a clear voice. Below about 0.4 there is nothing honest to say. */
export function voicedSeconds(track: PitchFrame[]): number {
  return runs(track).reduce((s, r) => s + (r.at(-1)!.t - r[0]!.t), 0);
}
