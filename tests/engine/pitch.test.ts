import { describe, expect, it } from "vitest";
import { cleanTrack, detectPitch, endOf, groupMoves, readFrame, steps, trackOf, voicedSeconds, type Move } from "@/components/accent/pitch";
import { readMelody } from "@/components/accent/melody";
import { heardWhich } from "@/components/accent/sounds";
import sounds from "@/content/generated/sounds.json";

const RATE = 48000;
/** A voice-like wave: a base tone that can glide, plus weaker overtones. */
function voice(seconds: number, hz: (t: number) => number, o: { gain?: (t: number) => number; noise?: number; tones?: number[] } = {}): Float32Array {
  const out = new Float32Array(Math.round(seconds * RATE)), tones = o.tones ?? [1, 0.6, 0.35, 0.2];
  let phase = 0, seed = 3;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    phase += (2 * Math.PI * hz(t)) / RATE;
    seed = (seed * 16807) % 2147483647;
    out[i] = 0.2 * (o.gain?.(t) ?? 1) * tones.reduce((s, a, k) => s + a * Math.sin(phase * (k + 1)), 0) + (o.noise ?? 0) * ((seed / 2147483647) * 2 - 1);
  }
  return out;
}
const join = (...parts: Float32Array[]) => { const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out; };
const quiet = (s: number) => new Float32Array(Math.round(s * RATE));
const track = (x: Float32Array) => cleanTrack(trackOf(x, RATE));

describe("detectPitch", () => {
  it.each([75, 98, 120, 165, 220, 300, 390])("finds %i Hz within one per cent", (hz) => {
    const p = detectPitch(voice(0.05, () => hz), RATE)!;
    expect(Math.abs(p.hz - hz) / hz).toBeLessThan(0.01);
    expect(p.clarity).toBeGreaterThan(0.9);
  });
  it("works at other sample rates", () => {
    for (const rate of [16000, 22050, 44100]) {
      const x = Float32Array.from({ length: Math.round(rate * 0.05) }, (_, i) => 0.3 * Math.sin((2 * Math.PI * 180 * i) / rate));
      expect(Math.abs(detectPitch(x, rate)!.hz - 180)).toBeLessThan(2);
    }
  });
  it("finds the voice when the base tone is weak, as on a phone microphone", () => {
    expect(Math.abs(detectPitch(voice(0.05, () => 110, { tones: [0.15, 0.8, 0.7, 0.4] }), RATE)!.hz - 110)).toBeLessThan(2);
  });
  it("does not trust noise, silence or a piece that is too short", () => {
    expect(readFrame(voice(0.05, () => 100, { gain: () => 0, noise: 0.2 }), RATE, 0).hz).toBeNull();
    expect(readFrame(quiet(0.05), RATE, 0).hz).toBeNull();
    expect(detectPitch(voice(0.01, () => 100), RATE)).toBeNull();
    expect(detectPitch(new Float32Array(0), RATE)).toBeNull();
  });
  it("ignores a constant offset from a cheap microphone", () => {
    const x = voice(0.05, () => 150).map((v) => v + 0.4);
    expect(Math.abs(detectPitch(x, RATE)!.hz - 150)).toBeLessThan(2);
  });
});

describe("endOf", () => {
  const glide = (a: number, b: number, len = 1.2) => (t: number) => (t < len - 0.5 ? a : a + ((b - a) * (t - (len - 0.5))) / 0.5);
  it("hears a rise, a fall and a level end", () => {
    expect(endOf(track(voice(1.2, glide(130, 190)))).move).toBe("up");
    expect(endOf(track(voice(1.2, glide(180, 115)))).move).toBe("down");
    expect(endOf(track(voice(1.2, () => 150))).move).toBe("flat");
  });
  it("works for high voices and with some room noise", () => {
    expect(endOf(track(voice(1.2, glide(220, 330), { noise: 0.02 }))).move).toBe("up");
    expect(endOf(track(voice(1.2, glide(300, 190), { noise: 0.02 }))).move).toBe("down");
  });
  it("counts an early drop that stays low as a fall", () => {
    expect(endOf(track(voice(1.6, (t) => (t < 0.9 ? 170 : t < 1.05 ? 170 - ((t - 0.9) / 0.15) * 50 : 120)))).move).toBe("down");
  });
  it("is not fooled by silence after the last word", () => {
    expect(endOf(track(join(voice(1.2, glide(130, 190)), quiet(1.5)))).move).toBe("up");
  });
  it("says so when there is not enough voice", () => {
    expect(endOf(track(quiet(1))).move).toBe("unclear");
    expect(endOf(track(voice(0.06, () => 140))).move).toBe("unclear");
    expect(endOf([]).move).toBe("unclear");
  });
});

describe("cleanTrack", () => {
  it("repairs half and double pitch mistakes", () => {
    const raw = trackOf(voice(1, () => 160), RATE).map((f, i) => ({ ...f, hz: f.hz && (i % 17 === 9 ? f.hz / 2 : i % 23 === 5 ? f.hz * 2 : f.hz) }));
    for (const f of cleanTrack(raw)) if (f.hz) expect(Math.abs(steps(f.hz, 160))).toBeLessThan(0.5);
  });
  it("drops a quiet voice in the background", () => {
    const t = track(join(voice(0.8, () => 140), voice(0.6, () => 230, { gain: () => 0.03 })));
    expect(t.filter((f) => f.hz && f.t > 0.95)).toHaveLength(0);
  });
  it("measures only the voiced time", () => {
    const s = voicedSeconds(track(join(voice(0.6, () => 140), quiet(0.5), voice(0.4, () => 140))));
    expect(s).toBeGreaterThan(0.85); expect(s).toBeLessThan(1.05);
  });
});

describe("groupMoves", () => {
  it("reads a list: up, up, down", () => {
    const up = (t: number) => 140 + t * 90, down = (t: number) => 180 - t * 130;
    expect(groupMoves(track(join(voice(0.5, up), quiet(0.3), voice(0.5, up), quiet(0.3), voice(0.5, down))))).toEqual(["up", "up", "down"]);
  });
});

describe("readMelody", () => {
  const end = (move: Move) => ({ move, by: 0, from: 0, to: 1 });
  it("expects a fall for facts, lists and prices, and a rise for questions", () => {
    for (const t of ["statement", "list", "price"] as const) { expect(readMelody(t, end("down"), 1).fits).toBe(true); expect(readMelody(t, end("up"), 1).fits).toBe(false); }
    expect(readMelody("question", end("up"), 1).fits).toBe(true);
    expect(readMelody("question", end("down"), 1).fits).toBe(false);
  });
  it("does not judge what it cannot see", () => {
    expect(readMelody("price", end("unclear"), 1).fits).toBeNull();
    expect(readMelody("price", end("down"), 0.2).fits).toBeNull();
  });
  it("counts the rises inside a list", () => {
    expect(readMelody("list", end("down"), 2, ["up", "up", "down"]).detail).toContain("finished list");
    expect(readMelody("list", end("down"), 2, ["up", "flat", "down"]).detail).toContain("Only 1 of the first 2");
  });
});
describe("heardWhich", () => {
  it("tells practice words apart and accepts words that sound the same", () => {
    expect(heardWhich("I said wail", "veil", "whale")).toBe("b");
    expect(heardWhich("Vest.", "vest", "west")).toBe("a");
    expect(heardWhich("vest west", "vest", "west")).toBe("both");
    expect(heardWhich("banana", "vest", "west")).toBeNull();
  });
  it("has no practice pair that counts as the same word", () => {
    for (const s of sounds) for (const p of s.pairs) { expect(heardWhich(p.a, p.a, p.b), `${p.a}/${p.b}`).toBe("a"); expect(heardWhich(p.b, p.a, p.b), `${p.a}/${p.b}`).toBe("b"); }
  });
});
