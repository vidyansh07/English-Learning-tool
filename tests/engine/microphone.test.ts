import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Ear, forgetServiceProblems, type EarEnv, type EarOptions, type EarView, type Recogniser } from "@/lib/speech/ear";
import { micProblem, type Tape, type TapeEvents } from "@/lib/speech/mic";
import { micIsOn, onMicOpen, takeMic, voiceMaySpeak } from "@/lib/speech/turns";

/** A browser recogniser that does what the test tells it to. */
class Rec implements Recogniser {
  static all: Rec[] = [];
  static onStart: (r: Rec) => void = (r) => r.onstart?.();
  lang = ""; continuous = false; interimResults = false; maxAlternatives = 1; on = false; starts = 0; list: { isFinal: boolean; 0: { transcript: string } }[] = [];
  onstart: Recogniser["onstart"] = null; onaudiostart: Recogniser["onaudiostart"] = null; onresult: Recogniser["onresult"] = null; onerror: Recogniser["onerror"] = null; onend: Recogniser["onend"] = null;
  constructor() { Rec.all.push(this); }
  start() { if (this.on) throw new Error("already started"); this.on = true; this.starts++; this.list = []; Rec.onStart(this); }
  stop() { setTimeout(() => this.end(), 20); }
  abort() { this.end(); }
  end() { if (!this.on) return; this.on = false; this.onend?.(); }
  say(text: string, isFinal = false) { if (this.list.length && !this.list.at(-1)!.isFinal) this.list.pop(); this.list.push({ isFinal, 0: { transcript: text } }); this.onresult?.({ results: this.list }); }
  fail(error: string) { this.onerror?.({ error }); this.end(); }
}
interface FakeTape extends Tape { open: boolean; events: TapeEvents }
function world(over: Partial<EarEnv> = {}, opts: EarOptions = {}) {
  const tapes: FakeTape[] = [], sent: Blob[] = [], w = { hidden: false, permission: "granted" as PermissionState, tapes, sent, answer: async (_: Blob) => "text from the recording" };
  const env: EarEnv = {
    recogniser: () => Rec, canRecord: () => true, phone: () => true, appleTouch: () => false, hidden: () => w.hidden, online: () => true,
    permission: async () => w.permission, link: () => "blob:1", transcribe: async (b) => { sent.push(b); return w.answer(b); },
    openTape: async (events) => { const t: FakeTape = { open: true, events, stop: async () => { t.open = false; return new Blob(["sound"]); }, drop: () => { t.open = false; }, mark: () => {}, pauses: () => 2 }; tapes.push(t); return t; },
    ...over,
  };
  const ear = new Ear(env), states: EarView["state"][] = [];
  ear.configure(opts);
  ear.subscribe(() => { if (states.at(-1) !== ear.view().state) states.push(ear.view().state); });
  return Object.assign(w, { ear, states });
}
const rec = () => Rec.all.at(-1)!, tick = (ms = 0) => vi.advanceTimersByTimeAsync(ms);

beforeEach(() => { vi.useFakeTimers(); Rec.all = []; Rec.onStart = (r) => r.onstart?.(); forgetServiceProblems(); });
afterEach(() => { expect(micIsOn(), "the microphone is free after every test").toBe(false); vi.useRealTimers(); });

describe("one turn at the microphone", () => {
  it("goes through its states and returns the words", async () => {
    const { ear, states } = world();
    void ear.start(); await tick();
    rec().say("we build"); rec().say("we build websites", true);
    await tick(3000);
    const heard = ear.stop(); await tick(50);
    expect(await heard).toMatchObject({ text: "we build websites" });
    expect((await heard).seconds).toBeCloseTo(3, 1);
    expect(states).toEqual(["starting", "listening", "thinking", "idle"]);
    expect(ear.view()).toMatchObject({ live: "we build websites", problem: null, kept: null });
  });
  it("joins the short rounds of a phone, and repeated results do not double the words", async () => {
    const { ear } = world();
    void ear.start(); await tick();
    rec().say("first we listen", true); rec().onresult!({ results: rec().list });
    await tick(500); rec().end(); await tick();
    expect(rec().starts).toBe(2);
    rec().say("then we build", true);
    const heard = ear.stop(); await tick(50);
    expect((await heard).text).toBe("first we listen then we build");
  });
  it("opens one microphone for a double tap, and two stops give one result", async () => {
    const { ear } = world();
    void ear.start(); void ear.start(); await tick();
    expect(Rec.all).toHaveLength(1);
    expect(ear.tooSoon()).toBe(true); await tick(500); expect(ear.tooSoon()).toBe(false);
    rec().say("hello");
    const a = ear.stop(), b = ear.stop(); await tick(50);
    expect(a).toBe(b);
    expect((await a).text).toBe("hello");
  });
  it("survives strict mode: start, unmount, start again", async () => {
    const { ear, tapes } = world({ phone: () => false });
    void ear.start(); ear.cancel(); void ear.start(); await tick();
    expect(tapes.map((t) => t.open)).toEqual([false, true]);
    expect(ear.view().state).toBe("listening");
    ear.cancel(); expect(tapes.some((t) => t.open)).toBe(false);
  });
  it("ignores late events of an older turn", async () => {
    const { ear } = world();
    void ear.start(); await tick();
    const old = rec(), late = old.onresult!, end = old.onend!, error = old.onerror!;
    ear.cancel(); void ear.start(); await tick();
    late({ results: [{ isFinal: true, 0: { transcript: "ghost" } }] }); error({ error: "network" }); end();
    expect(ear.view()).toMatchObject({ state: "listening", live: "", problem: null });
    ear.cancel();
  });
});

describe("the clock", () => {
  it("starts when the microphone opens, not while the phone asks", async () => {
    Rec.onStart = () => {};
    const w = world(); w.permission = "prompt";
    void w.ear.start(); await tick(8000);
    expect(w.ear.view()).toMatchObject({ state: "starting", asking: true, seconds: 0 });
    rec().onstart!(); await tick(6000);
    expect(w.ear.view()).toMatchObject({ state: "listening", asking: false });
    rec().say("hello");
    const heard = w.ear.stop(); await tick(50);
    expect((await heard).seconds).toBeCloseTo(6, 1);
  });
  it("trusts a granted permission when the browser never says it started", async () => {
    Rec.onStart = () => {};
    const { ear } = world();
    void ear.start(); await tick(1000); expect(ear.view().state).toBe("starting");
    await tick(1500); expect(ear.view().state).toBe("listening");
    ear.cancel();
  });
  it("gives up when nobody answers the question", async () => {
    Rec.onStart = () => {};
    const w = world(); w.permission = "prompt";
    void w.ear.start(); await tick(61_000);
    expect(w.ear.view()).toMatchObject({ state: "idle", problem: "blocked" });
  });
});

describe("nothing that was said gets lost", () => {
  it("keeps the words after a network drop, hands them over, or goes on", async () => {
    const { ear } = world();
    void ear.start(); await tick(); rec().say("we help small clinics"); await tick(4000);
    rec().fail("network"); await tick();
    expect(ear.view()).toMatchObject({ state: "idle", problem: "network", kept: "words", live: "we help small clinics" });
    void ear.resume(); await tick(); rec().say("with voice agents", true); await tick(2000);
    expect(ear.view().live).toBe("we help small clinics with voice agents");
    rec().fail("network"); await tick();
    const heard = await ear.reuse();
    expect(heard.text).toBe("we help small clinics with voice agents");
    expect(heard.seconds).toBeCloseTo(6, 1);
    expect((await ear.reuse()).text).toBe("");
  });
  it("closes the microphone when the page is hidden and never opens it again by itself", async () => {
    const w = world({ phone: () => false });
    void w.ear.start(); await tick(); rec().say("so the next step"); await tick(2000);
    w.hidden = true; w.ear.leave(); await tick(20_000);
    expect(w.tapes[0]!.open).toBe(false);
    expect(Rec.all).toHaveLength(1); expect(rec().on).toBe(false);
    expect(w.ear.view()).toMatchObject({ state: "idle", problem: "interrupted", kept: "words", live: "so the next step" });
  });
  it("does not restart after the phone stopped the recogniser", async () => {
    const { ear } = world();
    void ear.start(); await tick(); rec().say("hello there"); rec().fail("aborted"); await tick(5000);
    expect(rec().starts).toBe(1);
    expect(ear.view()).toMatchObject({ state: "idle", problem: "interrupted", kept: "words" });
  });
  it("keeps the recording when sending fails, tries once more by itself, and can send it again", async () => {
    const w = world({ recogniser: () => undefined }, { aiReady: true });
    w.answer = async () => { throw new Error("502"); };
    void w.ear.start(); await tick(5000);
    const heard = w.ear.stop(); await tick(2000);
    expect((await heard).text).toBe("");
    expect(w.sent).toHaveLength(2);
    expect(w.ear.view()).toMatchObject({ state: "idle", problem: "transcribe-failed", kept: "recording" });
    w.answer = async () => "a talk about clinics";
    expect(await w.ear.reuse()).toMatchObject({ text: "a talk about clinics", pauses: 2 });
    expect(w.sent.every((b) => b === w.sent[0])).toBe(true);
  });
  it("does not try a wrong passcode twice", async () => {
    const w = world({ recogniser: () => undefined }, { aiReady: true });
    w.answer = async () => { throw Object.assign(new Error("no"), { code: "passcode" }); };
    void w.ear.start(); await tick(2000); void w.ear.stop(); await tick(2000);
    expect(w.sent).toHaveLength(1);
  });
  it("returns nothing when the learner has moved on, so no screen is pulled back", async () => {
    const w = world({ recogniser: () => undefined }, { aiReady: true });
    w.answer = () => new Promise((f) => setTimeout(() => f("too late"), 5000));
    void w.ear.start(); await tick(3000);
    const heard = w.ear.stop(); await tick(500); w.ear.cancel(); await tick(6000);
    expect((await heard).text).toBe("");
    expect(w.ear.view()).toMatchObject({ state: "idle", live: "" });
  });
});

describe("when the browser's speech service says no", () => {
  it("goes on with a recording when Whisper is ready, also next time", async () => {
    const w = world({}, { aiReady: true });
    Rec.onStart = (r) => setTimeout(() => r.fail("service-not-allowed"), 5);
    void w.ear.start(); await tick(10);
    expect(w.ear.view()).toMatchObject({ state: "listening", mode: "record", problem: null });
    await tick(4000);
    const heard = w.ear.stop(); await tick(50);
    expect(await heard).toMatchObject({ text: "text from the recording" });
    void w.ear.start(); await tick(10);
    expect(Rec.all).toHaveLength(1); // did not ask the browser again
    w.ear.cancel();
  });
  it("explains Dictation on an iPhone without AI", async () => {
    const { ear } = world({ appleTouch: () => true });
    Rec.onStart = (r) => setTimeout(() => r.fail("service-not-allowed"), 5);
    void ear.start(); await tick(10);
    expect(ear.view()).toMatchObject({ state: "idle", problem: "dictation", mode: "live" });
  });
  it("on a laptop the running recording saves the whole talk", async () => {
    const w = world({ phone: () => false }, { aiReady: true });
    void w.ear.start(); await tick(); rec().say("the first half"); await tick(3000);
    rec().fail("network"); await tick(3000);
    expect(w.ear.view()).toMatchObject({ state: "listening", mode: "record", live: "the first half" });
    w.answer = async () => "the first half and the second half";
    const heard = w.ear.stop(); await tick(50);
    expect(await heard).toMatchObject({ text: "the first half and the second half" });
    expect((await heard).seconds).toBeCloseTo(6, 1);
  });
  it("closes the laptop microphone after an error without AI", async () => {
    const w = world({ phone: () => false });
    void w.ear.start(); await tick(); rec().say("hello"); rec().fail("network"); await tick(10);
    expect(w.tapes.map((t) => t.open)).toEqual([false]);
  });
  it("tries again when Android is still busy with the last round, but not for ever", async () => {
    const { ear } = world();
    void ear.start(); await tick(); rec().say("one", true); rec().end(); await tick(500);
    rec().fail("not-allowed"); await tick(400);
    expect(ear.view().state).toBe("listening");
    expect(rec().on).toBe(true);
    Rec.onStart = (r) => setTimeout(() => r.fail("not-allowed"), 5);
    rec().end(); await tick(5000);
    expect(ear.view()).toMatchObject({ state: "idle", kept: "words", live: "one" });
    expect(rec().starts).toBeLessThan(9);
  });
});

describe("why the microphone did not open", () => {
  const named = (name: string) => Object.assign(new Error(), { name });
  it("tells a busy microphone from a blocked or missing one", () => {
    expect(["NotAllowedError", "SecurityError", "NotReadableError", "AbortError", "NotFoundError"].map((n) => micProblem(named(n)))).toEqual(["blocked", "blocked", "busy", "busy", "no-mic"]);
  });
  it("shows it and is ready for the next try", async () => {
    let busy = true;
    const w = world({ phone: () => false }), open = w.ear["env"].openTape;
    w.ear["env"].openTape = async (e) => { if (busy) throw named("NotReadableError"); return open(e); };
    void w.ear.start(); await tick();
    expect(w.ear.view()).toMatchObject({ state: "idle", problem: "busy" });
    busy = false; void w.ear.start(); await tick();
    expect(w.ear.view()).toMatchObject({ state: "listening", problem: null });
    w.ear.cancel();
  });
});

describe("the voice and the microphone take turns", () => {
  it("opening the microphone stops the voice, and the voice waits until it is closed", async () => {
    const stop = vi.fn(), off = onMicOpen(stop), { ear } = world();
    void ear.start(); await tick();
    expect(stop).toHaveBeenCalledOnce();
    expect(voiceMaySpeak()).toBe(false);
    expect(ear.view().refused).toBe(true); await tick(3100); expect(ear.view().refused).toBe(false);
    ear.cancel(); expect(voiceMaySpeak()).toBe(true); off();
  });
  it("a second microphone closes the first", async () => {
    const a = world(), b = world();
    void a.ear.start(); await tick(); rec().say("first"); void b.ear.start(); await tick();
    expect(a.ear.view()).toMatchObject({ state: "idle", kept: "words" });
    expect(b.ear.view().state).toBe("listening");
    b.ear.cancel();
  });
  it("an old turn cannot give away the new one", () => {
    const first = takeMic({ yield: () => {} }), second = takeMic({ yield: () => {} });
    first(); expect(micIsOn()).toBe(true); second(); expect(micIsOn()).toBe(false);
  });
});
