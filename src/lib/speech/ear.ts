/**
 * One microphone turn, as a small state machine without React or browser globals, so it can be tested.
 *
 *   idle ──start──▶ starting ──microphone open──▶ listening ──stop──▶ thinking ──▶ idle
 *                      └───────── error, page left ──────┴──────────────────────────▶ idle, with a problem
 *
 * Rules:
 *  - Only `idle` can start, so a double tap opens one microphone. Every start, cancel and unmount begins a new
 *    `run`, and anything that arrives late from an older run is ignored and its microphone is closed.
 *  - The clock starts when the microphone is open, not while the phone asks for permission.
 *  - What was heard is never thrown away by an error. `kept` says what is left, `reuse` hands it over, and
 *    `resume` goes on from there.
 */
import { micProblem, type Tape, type TapeEvents } from "./mic";
import { takeMic } from "./turns";

interface RecResult { isFinal: boolean; 0: { transcript: string } }
interface RecEvent { results: ArrayLike<RecResult> }
export interface Recogniser { lang: string; continuous: boolean; interimResults: boolean; maxAlternatives: number; start(): void; stop(): void; abort(): void; onstart: (() => void) | null; onaudiostart: (() => void) | null; onresult: ((e: RecEvent) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null }
export type RecogniserClass = new () => Recogniser;

export interface Heard { text: string; seconds: number; pauses?: number; audio?: Blob; audioUrl?: string }
export type ListenState = "idle" | "starting" | "listening" | "thinking";
export type ListenProblem = "blocked" | "no-mic" | "busy" | "unsupported" | "network" | "dictation" | "service" | "interrupted" | "no-speech" | "transcribe-failed" | null;

export interface EarView {
  state: ListenState;
  /** Everything heard so far, including words that may still change. */
  live: string;
  seconds: number;
  /** 0–1 loudness, for the mic animation. */
  level: number;
  problem: ListenProblem;
  /** "live" = words appear while speaking; "record" = words appear after stopping; "none" = type instead. */
  mode: "live" | "record" | "none";
  /** After a problem: words that can still be used, or a recording that is not text yet. */
  kept: "words" | "recording" | null;
  /** The browser is probably showing its permission question. */
  asking: boolean;
  /** Someone tapped a listen button while the microphone was on. */
  refused: boolean;
}
export interface EarOptions { aiReady?: boolean; record?: boolean; preferWhisper?: boolean }
/** Everything the machine needs from the browser. */
export interface EarEnv {
  recogniser: () => RecogniserClass | undefined;
  canRecord: () => boolean;
  /** Phones lend the microphone to one user at a time: the recogniser or a recording. */
  phone: () => boolean;
  appleTouch: () => boolean;
  openTape: (on: TapeEvents) => Promise<Tape>;
  permission: () => Promise<PermissionState | "unknown">;
  hidden: () => boolean;
  online: () => boolean;
  transcribe: (audio: Blob) => Promise<string>;
  link: (audio: Blob) => string;
}

/** One stretch of speaking. A talk has a second part when the learner goes on after an interruption. */
interface Part { words: string; /** The words must come from the recording. */ send: boolean; text?: string; tape?: Blob; pauses?: number }
interface Session { part: Part; rec: Recogniser | null; /** The recogniser was started and has not ended. */ running: boolean; tape: Tape | null; openedAt: number | null; base: number; closing: boolean; timers: Set<ReturnType<typeof setTimeout>>; tick?: ReturnType<typeof setInterval>; giveBack: () => void }

const BLANK: EarView = { state: "idle", live: "", seconds: 0, level: 0, problem: null, mode: "none", kept: null, asking: false, refused: false };
const join = (a: string, b: string) => `${a} ${b}`.replace(/\s+/g, " ").trim();
const TRIES = 4, OPEN_AFTER = 1500, GIVE_UP = 60_000, RETRY_SENDING = 800;

/** The browser's own service said no. While this lasts and Whisper is ready, recordings are used. Shared by all screens. */
let serviceDownUntil = 0;
export const forgetServiceProblems = () => { serviceDownUntil = 0; };

export class Ear {
  private now: EarView = BLANK;
  private subs = new Set<() => void>();
  private opts: EarOptions = {};
  private parts: Part[] = [];
  private s: Session | null = null;
  private run = 0;
  private ending: Promise<Heard> | null = null;
  private refusedTimer?: ReturnType<typeof setTimeout>;
  constructor(private env: EarEnv) {}

  view = () => this.now;
  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  private set(change: Partial<EarView>): void {
    if (!(Object.keys(change) as (keyof EarView)[]).some((k) => this.now[k] !== change[k])) return;
    this.now = { ...this.now, ...change };
    this.subs.forEach((f) => f());
  }
  configure = (opts: EarOptions) => { this.opts = opts; if (!this.s) this.set({ mode: this.mode() }); };
  private canSend = () => Boolean(this.opts.aiReady) && this.env.canRecord();
  private mode(): EarView["mode"] {
    const live = Boolean(this.env.recogniser()), send = this.canSend();
    if (send && (!live || this.opts.preferWhisper || Date.now() < serviceDownUntil)) return "record";
    return live ? "live" : "none";
  }
  private words = () => this.parts.reduce((all, p) => join(all, p.text ?? p.words), "");
  private seconds = (s: Session) => s.base + (s.openedAt === null ? 0 : (performance.now() - s.openedAt) / 1000);
  private later(s: Session, f: () => void, ms: number): void { const t = setTimeout(() => { s.timers.delete(t); f(); }, ms); s.timers.add(t); }

  /* ---------- Opening ---------- */
  start = () => this.open(false);
  /** Go on with a talk that was interrupted: the words and the time so far stay. */
  resume = () => this.open(this.now.kept !== null);

  private async open(goOn: boolean): Promise<void> {
    if (this.now.state !== "idle") return;
    this.run++;
    if (!goOn) this.parts = [];
    const mode = this.mode(), base = goOn ? this.now.seconds : 0;
    if (mode === "none") { this.set({ ...BLANK, mode, problem: "unsupported" }); return; }
    const part: Part = { words: "", send: mode === "record" };
    const s: Session = (this.s = { part, rec: null, running: false, tape: null, openedAt: null, base, closing: false, timers: new Set(), giveBack: () => {} });
    this.set({ ...BLANK, mode, state: "starting", seconds: base, live: this.words() });
    this.parts.push(part);
    s.giveBack = takeMic({ yield: () => void this.interrupt("interrupted"), refused: this.refuse });
    this.watchOpening(s);
    if (mode === "record" || (this.opts.record !== false && this.env.canRecord() && !this.env.phone())) if (!(await this.record(s))) return;
    if (part.send) this.opened(s); else this.listen(s);
  }
  private alive = (s: Session) => this.s === s && !s.closing;

  /** False when this session is over. */
  private async record(s: Session): Promise<boolean> {
    try {
      const tape = await this.env.openTape({ level: (level) => { if (this.alive(s)) this.set({ level }); }, lost: () => { if (this.alive(s)) void this.interrupt("interrupted"); } });
      if (!this.alive(s)) { tape.drop(); return false; }
      s.tape = tape;
      return true;
    } catch (e) {
      if (!this.alive(s)) return false;
      const problem = micProblem(e);
      if (problem === "unsupported" && !s.part.send) return true; // no recording here, but the live words still work
      void this.interrupt(problem);
      return false;
    }
  }
  private opened(s: Session): void {
    if (!this.alive(s) || this.now.state !== "starting") return;
    if (this.env.hidden()) { void this.interrupt("interrupted"); return; }
    s.openedAt = performance.now();
    s.tape?.mark();
    s.tick = setInterval(() => this.set({ seconds: this.seconds(s) }), 200);
    this.set({ state: "listening", asking: false });
  }
  /** Notice the permission question, and browsers that never say the microphone is open. */
  private watchOpening(s: Session, waited = 0, granted = 0): void {
    this.later(s, () => void this.env.permission().then((p) => {
      if (!this.alive(s) || this.now.state !== "starting") return;
      const ms = waited + 500, ok = p === "granted" && s.running ? granted + 500 : 0;
      if (ok >= OPEN_AFTER) { this.opened(s); return; }
      if (ms >= GIVE_UP) { void this.interrupt(p === "granted" ? "busy" : "blocked"); return; }
      this.set({ asking: p !== "granted" && ms >= 1000 });
      this.watchOpening(s, ms, ok);
    }), 500);
  }

  /* ---------- The browser's recogniser ---------- */
  private listen(s: Session): void {
    let rec: Recogniser;
    try { rec = new (this.env.recogniser()!)(); } catch { void this.interrupt("unsupported"); return; }
    // `open`: this round really started. `fails`: rounds in a row that brought nothing at once.
    let open = false, fails = 0, before = "", why = "", began = 0;
    const mine = () => this.s === s && s.rec === rec;
    const begin = () => {
      if (!mine() || s.closing) return;
      open = false; before = s.part.words; began = performance.now();
      try { s.running = true; rec.start(); } catch { s.running = false; failed(); }
    };
    const failed = () => { if (++fails >= TRIES) void this.interrupt(why === "not-allowed" ? "blocked" : "busy"); else this.later(s, begin, fails * 300); };
    const isOpen = () => { if (!mine()) return; open = true; this.opened(s); };
    rec.lang = "en-AU"; rec.interimResults = true; rec.maxAlternatives = 1;
    // Android repeats results in continuous mode; short rounds that restart are reliable everywhere.
    rec.continuous = !this.env.phone();
    rec.onstart = rec.onaudiostart = isOpen;
    rec.onresult = (e) => {
      if (!mine()) return;
      // The list holds this whole round, so read all of it: some browsers send the same final words twice.
      let words = before;
      for (let i = 0; i < e.results.length; i++) words = join(words, e.results[i]![0].transcript);
      s.part.words = words;
      isOpen();
      this.set({ live: this.words() });
    };
    rec.onerror = ({ error }) => {
      if (!mine() || s.closing) return;
      why = error;
      switch (error) {
        // Not a permission problem once the microphone was open: Android says this while it is still busy with the last round.
        case "not-allowed": if (s.openedAt === null) void this.interrupt("blocked"); else open = false; return;
        case "service-not-allowed": void this.useRecording(s, this.env.appleTouch() ? "dictation" : "service"); return;
        case "network": void this.useRecording(s, "network"); return;
        case "audio-capture": void this.interrupt(this.env.phone() ? "busy" : "no-mic"); return;
        // The browser or the phone stopped it on purpose, for example for a call. Never switch the microphone on again by ourselves.
        case "aborted": void this.interrupt("interrupted"); return;
        case "language-not-supported": if (rec.lang === "en-US") void this.useRecording(s, "service"); else rec.lang = "en-US"; return;
      } // "no-speech" and the rest: the round ends and the next one starts
    };
    rec.onend = () => {
      if (!mine()) return;
      s.running = false;
      if (s.closing) return;
      if (this.env.hidden()) { void this.interrupt("interrupted"); return; }
      if (open && (s.part.words !== before || performance.now() - began > 400)) { fails = 0; begin(); } else failed();
    };
    s.rec = rec;
    begin();
  }
  /** The browser's speech service is not there. With Whisper ready, go on with a recording; otherwise stop and keep the words. */
  private async useRecording(s: Session, problem: "network" | "dictation" | "service"): Promise<void> {
    if (problem !== "network") serviceDownUntil = Infinity;
    // Online and refused before the first word: some browsers offer recognition but never answer.
    else if (!this.words() && this.env.online()) serviceDownUntil = Date.now() + 600_000;
    if (!this.canSend() || (!s.tape && s.part.words)) { void this.interrupt(problem); return; }
    this.letGo(s);
    s.part.send = true;
    this.set({ mode: "record" });
    if (!s.tape) {
      clearInterval(s.tick); s.openedAt = null;
      this.set({ state: "starting", seconds: s.base });
      this.watchOpening(s);
      if (!(await this.record(s))) return;
    }
    this.opened(s);
  }

  /* ---------- Closing ---------- */
  private letGo(s: Session): void {
    const rec = s.rec;
    s.rec = null; s.running = false;
    if (!rec) return;
    rec.onstart = rec.onaudiostart = rec.onresult = rec.onend = rec.onerror = null;
    try { rec.abort(); } catch { /* already stopped */ }
  }
  /** Close everything this session opened. `gently` waits for the last words of the recogniser. */
  private async close(s: Session, gently: boolean): Promise<void> {
    s.closing = true;
    clearInterval(s.tick); s.timers.forEach(clearTimeout); s.timers.clear();
    const { rec, tape } = s;
    if (gently && rec && s.running) await new Promise<void>((done) => {
      const t = setTimeout(done, 1500);
      rec.onerror = null;
      rec.onend = () => { clearTimeout(t); done(); };
      try { rec.stop(); } catch { clearTimeout(t); done(); }
    });
    this.letGo(s);
    if (tape) { s.part.pauses = tape.pauses(); s.part.tape = await tape.stop(); }
    s.giveBack();
  }
  /** Close at once, without waiting for anything. */
  private kill(): void {
    const s = this.s;
    this.s = null; this.ending = null; this.run++;
    if (!s) return;
    s.closing = true;
    clearInterval(s.tick); s.timers.forEach(clearTimeout); s.timers.clear();
    this.letGo(s); s.tape?.drop(); s.giveBack();
  }
  /** Stop because something went wrong, and keep what was said. */
  private async interrupt(problem: Exclude<ListenProblem, null>): Promise<void> {
    const s = this.s, run = this.run;
    if (!s || s.closing) return;
    const seconds = this.seconds(s);
    s.closing = true;
    if (s.openedAt !== null) this.set({ state: "thinking" });
    this.set({ seconds, level: 0, asking: false });
    await this.close(s, false);
    if (run !== this.run) return;
    this.s = null;
    // Under a second of sound holds no words.
    if (s.part.tape && seconds - s.base < 1) s.part.tape = undefined;
    this.rest(problem);
  }
  private rest(problem: ListenProblem): void {
    const kept = this.parts.some((p) => p.send && p.tape && p.text === undefined) ? "recording" : this.words() ? "words" : null;
    if (!kept) this.parts = [];
    this.set({ state: "idle", problem, kept, live: this.words(), mode: this.mode() });
  }

  /** The microphone opened a moment ago, so this tap is the second half of a double tap and must not stop it. */
  tooSoon = () => { const at = this.s?.openedAt ?? null; return at !== null && performance.now() - at < 400; };

  /** Stop and get the result. Text is empty when nothing was heard, when it failed, or when the learner moved on. */
  stop = (): Promise<Heard> => {
    if (this.ending) return this.ending;
    const s = this.s, nothing = Promise.resolve({ text: "", seconds: this.now.seconds });
    if (!s) return this.now.kept === "words" ? this.reuse() : nothing;
    if (s.closing) return nothing;
    if (s.openedAt === null) { this.cancel(); return nothing; }
    const end = this.finish(s, this.run);
    this.ending = end;
    void end.finally(() => { if (this.ending === end) this.ending = null; });
    return end;
  };
  private async finish(s: Session, run: number): Promise<Heard> {
    const seconds = this.seconds(s);
    s.closing = true;
    this.set({ state: "thinking", seconds, level: 0 });
    await this.close(s, true);
    if (run !== this.run) return { text: "", seconds };
    this.s = null;
    return this.read(run);
  }
  /** Hand over what was kept after a problem. With `asIs`, use the words that are there and send nothing. */
  reuse = async (asIs = false): Promise<Heard> => {
    if (this.now.state !== "idle" || !this.now.kept) return { text: "", seconds: this.now.seconds };
    const run = ++this.run;
    this.set({ state: "thinking" });
    return this.read(run, asIs);
  };
  private async read(run: number, asIs = false): Promise<Heard> {
    const seconds = this.now.seconds;
    for (const p of this.parts) if (p.send && p.tape && p.text === undefined && !asIs) {
      try { p.text = (await this.send(p.tape, run)).trim() || p.words; }
      catch { if (run === this.run) this.rest("transcribe-failed"); return { text: "", seconds }; }
      if (run !== this.run) return { text: "", seconds };
    }
    const text = this.words(), only = this.parts.length === 1 ? this.parts[0]! : null, audio = only?.tape;
    const pauses = this.parts.every((p) => p.pauses !== undefined) ? this.parts.reduce((n, p) => n + p.pauses!, 0) : undefined;
    this.parts = [];
    this.set({ state: "idle", live: text, problem: text ? null : "no-speech", kept: null, mode: this.mode() });
    return { text, seconds, pauses, audio, audioUrl: audio && this.env.link(audio) };
  }
  /** One quiet second try: most failures are a short gap in the connection. */
  private async send(audio: Blob, run: number): Promise<string> {
    try { return await this.env.transcribe(audio); }
    catch (e) {
      const code = (e as { code?: unknown }).code;
      if (typeof code === "string" && code !== "failed" && code !== "busy") throw e; // a wrong passcode stays wrong
      await new Promise((f) => setTimeout(f, RETRY_SENDING));
      if (run !== this.run) throw e;
      return this.env.transcribe(audio);
    }
  }

  cancel = () => { this.kill(); this.parts = []; this.set({ ...BLANK, mode: this.mode() }); };
  /** The learner left the page or locked the phone. A permission question may also hide the page, so opening goes on. */
  leave = () => { if (this.now.state === "listening") void this.interrupt("interrupted"); };
  private refuse = () => { this.set({ refused: true }); clearTimeout(this.refusedTimer); this.refusedTimer = setTimeout(() => this.set({ refused: false }), 3000); };
}
