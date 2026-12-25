import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { chooseVoice, chunksOf, speak, spokenForm, stopSpeaking } from "@/lib/speech/tts";
import { takeMic } from "@/lib/speech/turns";

describe("the word that is lit while the voice reads", () => {
  it("points at the word that is spoken, in every sentence", () => {
    const text = "We can build it in one go, or we can start small. If neither feels right, say so.   And we'll **think** again.\n\nThe NDIS portal is SaaS, so it needs care. ".repeat(4).replace(/\*\*/g, "  ");
    for (const c of chunksOf(text)) {
      const { say, at } = spokenForm(c.text);
      expect(at).toHaveLength(say.length);
      expect(say).toBe(say.trim());
      for (const m of say.matchAll(/\S+/g)) {
        const original = text.slice(c.at + at[m.index]!).match(/^\S+/)![0];
        if (/^[NDIS]$/.test(m[0]) || m[0].startsWith("sass")) expect(original).toMatch(/^(NDIS|SaaS)/); else expect(original).toBe(m[0]);
      }
    }
  });
});

const local = { voiceURI: "david", localService: true, lang: "en-US", name: "David" }, online = { voiceURI: "google", localService: false, lang: "en-GB", name: "Google UK English Female" };
describe("which voice speaks", () => {
  it("uses only voices on the device without internet", () => {
    expect(chooseVoice([online, local], null, true)).toBe(online);
    expect(chooseVoice([online, local], "david", true)).toBe(local);
    expect(chooseVoice([online, local], "google", false)).toBe(local);
    expect(chooseVoice([online], null, false)).toBe(online); // better to try than to say nothing
    expect(chooseVoice([], null, true)).toBeUndefined();
  });
});

describe("speaking", () => {
  let said: string[], behave: (u: any) => void;
  beforeEach(() => {
    vi.useFakeTimers(); said = [];
    const synth = { speaking: false, pending: false, getVoices: () => [local, online], cancel: () => {}, speak: (u: any) => { said.push(`${u.voice.voiceURI}: ${u.text}`); behave(u); } };
    vi.stubGlobal("window", { speechSynthesis: synth }); vi.stubGlobal("speechSynthesis", synth);
    vi.stubGlobal("SpeechSynthesisUtterance", class { constructor(public text: string) {} });
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
  const speaks = (u: any) => { u.onstart(); setTimeout(() => u.onend(), 100); };

  it("is refused while the microphone is on", async () => {
    behave = speaks;
    const giveBack = takeMic({ yield: () => {} });
    expect(await speak("Hello there.")).toBe("stopped");
    expect(said).toEqual([]);
    giveBack();
    const r = speak("Hello there."); await vi.advanceTimersByTimeAsync(200);
    expect(await r).toBe("done");
  });
  it("is cut off when the microphone opens", async () => {
    behave = (u) => u.onstart();
    const r = speak("Hello there."); await vi.advanceTimersByTimeAsync(50);
    const giveBack = takeMic({ yield: () => {} }); await vi.advanceTimersByTimeAsync(200);
    expect(await r).toBe("stopped"); giveBack();
  });
  it("uses the voice on the device when the online one fails, and remembers it", async () => {
    behave = (u) => (u.voice === online ? setTimeout(() => u.onerror({ error: "network" }), 10) : speaks(u));
    const first = speak("Hello there."); await vi.advanceTimersByTimeAsync(300);
    expect(await first).toBe("done");
    expect(said).toEqual(["google: Hello there.", "david: Hello there."]);
    const second = speak("Again."); await vi.advanceTimersByTimeAsync(300);
    expect(await second).toBe("done"); expect(said.at(-1)).toBe("david: Again."); expect(said).toHaveLength(3);
    await vi.advanceTimersByTimeAsync(121_000); // later the online voice gets another chance
    const third = speak("Later."); await vi.advanceTimersByTimeAsync(10); expect(said).toContain("google: Later."); stopSpeaking(); await vi.advanceTimersByTimeAsync(200); await third;
  });
  it("does not wait for ever for an online voice", async () => {
    await vi.advanceTimersByTimeAsync(1_000_000);
    behave = (u) => { if (u.voice !== online) speaks(u); };
    const r = speak("Hello there."); await vi.advanceTimersByTimeAsync(3300);
    expect(await r).toBe("done"); expect(said).toHaveLength(2);
    stopSpeaking();
  });
});
