"use client";
/** The Word Rain engine: one animation loop, positions written straight to the elements, React only for adding and removing words. */
import { useCallback, useEffect, useRef, useState } from "react";
import { buzz, playSound } from "@/lib/sfx";
import { CALM_ROUNDS, fallSeconds, LIVES, RAIN_SECONDS, type DropKind, type RainRound, type RainTally } from "./rain";

export interface Drop { id: number; text: string; kind: DropKind; round: number; /** Number key. */ key: number; x: number; y: number; /** Seconds in the air, and when it was settled. */ age: number; end?: number; state: "live" | "caught" | "wrong" | "missed" | "gone" }
export interface Note { id: number; good: boolean; text: string }
const DROP_H = 50, GROUND = 26, SPACING = 86;

export function useRain({ rounds, calm, timers, onEnd }: { rounds: RainRound[]; calm: boolean; timers: boolean; onEnd: (t: RainTally) => void }) {
  const field = useRef<HTMLDivElement>(null), els = useRef(new Map<number, HTMLElement>());
  const [drops, setDrops] = useState<Drop[]>([]), [round, setRound] = useState(0), [lives, setLives] = useState(LIVES), [caught, setCaught] = useState(0), [left, setLeft] = useState(RAIN_SECONDS), [paused, setPaused] = useState(false), [note, setNote] = useState<Note | null>(null);
  const w = useRef({ drops: [] as Drop[], round: 0, next: 0, wait: 1.3, time: 0, lives: LIVES, over: false, paused: false, ids: 0, notes: 0, tally: { caught: 0, slips: 0, seconds: 0, full: false, words: [] } as RainTally });
  const end = useRef(onEnd);
  end.current = onEnd;

  const show = useCallback(() => setDrops([...w.current.drops]), []);
  const say = useCallback((good: boolean, text: string) => setNote({ id: ++w.current.notes, good, text }), []);
  const finish = useCallback((full: boolean) => {
    const g = w.current;
    if (g.over) return;
    g.over = true; g.tally.full = full; g.tally.seconds = g.time;
    g.drops.forEach((d) => { if (d.state === "live") d.state = "gone"; });
    show();
  }, [show]);
  const slip = useCallback(() => {
    const g = w.current;
    g.tally.slips++; g.lives--;
    setLives(g.lives); buzz(40); playSound("wrong");
    if (g.lives <= 0) finish(false);
  }, [finish]);

  /** Tap, click or number key on a word. */
  const hit = useCallback((id: number) => {
    const g = w.current, d = g.drops.find((x) => x.id === id);
    if (!d || d.state !== "live" || g.over || g.paused) return;
    const word = rounds[d.round]!.target, log = g.tally.words[d.round]!;
    if (d.kind === "twin") { d.state = "caught"; log.caught.push(d.text); g.tally.caught++; setCaught(g.tally.caught); buzz(); playSound(g.tally.caught % 5 === 0 ? "combo" : "right"); say(true, `${d.text}: ${word.synonyms.find((s) => s.word === d.text)?.nuance ?? `close to ${word.word}`}`); }
    else { d.state = "wrong"; log.wrong.push(d.text); say(false, d.kind === "opposite" ? `"${d.text}" is the opposite of "${word.word}".` : `"${d.text}" is not close to "${word.word}".`); slip(); }
    show();
  }, [rounds, say, show, slip]);
  const hitKey = useCallback((n: number) => { const d = w.current.drops.find((x) => x.key === n && x.state === "live" && x.y > -DROP_H * 0.6); if (d) hit(d.id); }, [hit]);
  const pause = useCallback((on: boolean) => { if (w.current.over) return; w.current.paused = on; setPaused(on); }, []);

  useEffect(() => {
    const g = w.current;
    if (!g.tally.words.length) g.tally.words.push({ entry: rounds[0]!.target, caught: [], missed: [], wrong: [] });
    let raf = 0, before = performance.now(), stop: ReturnType<typeof setTimeout> | undefined, shown = -1;
    const place = (text: string): { x: number; y: number } => {
      const W = field.current!.clientWidth, H = field.current!.clientHeight, width = Math.min(W * 0.5, text.length * 9.4 + 46), live = g.drops.filter((d) => d.state === "live");
      const spots = Array.from({ length: 14 }, () => ({ x: Math.random() * Math.max(1, W - width - 16) + 8, y: calm ? 14 + Math.random() * Math.max(1, H - DROP_H - GROUND - 40) : -DROP_H }));
      const room = (s: { x: number; y: number }) => Math.min(999, ...live.map((d) => (calm ? Math.max(Math.abs(d.y - s.y) * 2.2, Math.abs(d.x - s.x)) : Math.abs(d.x - s.x) + (d.y > SPACING * 1.6 ? 200 : 0))));
      return spots.sort((a, b) => room(b) - room(a))[0]!;
    };
    const step = (now: number) => {
      raf = requestAnimationFrame(step);
      const dt = Math.min(0.05, (now - before) / 1000); before = now;
      if (g.paused || !field.current) return;
      const H = field.current.clientHeight;
      if (g.over) { if (!stop) stop = setTimeout(() => end.current(g.tally), 1100); return; }
      g.time += dt;
      const life = fallSeconds(g.round, calm, timers), speed = (H - GROUND + DROP_H) / life, plan = rounds[g.round]!;
      let changed = false;
      // Next word of this round.
      g.wait -= dt;
      if (g.wait <= 0 && g.next < plan.drops.length) {
        const d = plan.drops[g.next++]!, used = new Set(g.drops.filter((x) => x.state === "live").map((x) => x.key)), key = [1, 2, 3, 4, 5, 6, 7, 8, 9].find((k) => !used.has(k)) ?? 0;
        g.drops = [...g.drops.filter((x) => x.state === "live" || g.time - (x.end ?? g.time) < 0.7), { id: ++g.ids, text: d.text, kind: d.kind, round: g.round, key, age: 0, state: "live", ...place(d.text) }];
        g.wait = calm ? (timers ? 1.7 : 2.4) : SPACING / speed;
        changed = true;
      }
      for (const d of g.drops) {
        const el = els.current.get(d.id);
        if (d.state !== "live") { d.end ??= g.time; continue; }
        d.age += dt;
        if (!calm) { d.y += speed * dt; if (el) el.style.transform = `translate3d(${d.x}px, ${d.y}px, 0)`; }
        else if (el) el.style.opacity = String(Math.max(0.42, Math.min(1, d.age * 4, 1.12 - (0.7 * d.age) / life)));
        if (calm ? d.age < life : d.y < H - GROUND - DROP_H * 0.72) continue;
        changed = true;
        if (d.kind !== "twin") { d.state = "gone"; continue; }
        d.state = "missed"; g.tally.words[d.round]!.missed.push(d.text);
        say(false, `Missed: "${d.text}" is close to "${plan.target.word}".`);
        slip();
      }
      // All twins of this word are settled: the rest dissolves and the next word comes.
      const open = g.drops.some((d) => d.state === "live" && d.kind === "twin"), more = plan.drops.slice(g.next).some((d) => d.kind === "twin");
      if (!open && !more && !g.over) {
        g.drops.forEach((d) => { if (d.state === "live") d.state = "gone"; });
        if (g.round + 1 >= (timers ? rounds.length : Math.min(rounds.length, CALM_ROUNDS))) finish(true);
        else { g.round++; g.next = 0; g.wait = 1.5; g.tally.words.push({ entry: rounds[g.round]!.target, caught: [], missed: [], wrong: [] }); setRound(g.round); }
        changed = true;
      }
      if (timers) { const s = Math.max(0, Math.ceil(RAIN_SECONDS - g.time)); if (s !== shown) { shown = s; setLeft(s); } if (s <= 0) finish(true); }
      if (changed) show();
    };
    raf = requestAnimationFrame(step);
    const hidden = () => { if (document.visibilityState === "hidden") pause(true); };
    document.addEventListener("visibilitychange", hidden);
    return () => { cancelAnimationFrame(raf); clearTimeout(stop); document.removeEventListener("visibilitychange", hidden); };
  }, [rounds, calm, timers, finish, pause, say, show, slip]);

  const bind = useCallback((id: number) => (el: HTMLElement | null) => { if (el) els.current.set(id, el); else els.current.delete(id); }, []);
  return { field, bind, drops, round, lives, caught, left, paused, pause, note, hit, hitKey };
}
