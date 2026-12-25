"use client";
/** Three reels that really spin: each strip is a list of real cards, and the last one is where it stops. */
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Animal } from "@/components/art/Animal";
import type { Persona } from "@/content/schema";
import { sample } from "@/engine/random";
import { playSound } from "@/lib/sfx";
import type { PitchTopic, Twist } from "./pitches";
import s from "./reels.module.css";

export interface Spin { id: number; client: Persona; topic: PitchTopic; twist: Twist }

export const ClientCard = ({ p }: { p: Persona }) => <><Animal name={p.animal} mood="calm" size={60} /><span className={s.lines}><strong>{p.name}</strong><span>{p.business.split(",")[0]}</span></span></>;

/** One window. `spin` = 0 shows the first card and waits. */
function Reel({ label, spin, cards, ms, still, onStop }: { label: string; spin: number; cards: ReactNode[]; ms: number; still: boolean; onStop: () => void }) {
  const win = useRef<HTMLDivElement>(null), strip = useRef<HTMLDivElement>(null), stop = useRef(onStop), [resting, setResting] = useState(true);
  stop.current = onStop;
  const last = cards.length - 1;
  useLayoutEffect(() => {
    if (!spin || !strip.current || !win.current) return;
    if (still) { stop.current(); return; }
    setResting(false);
    const h = win.current.offsetHeight;
    const run = strip.current.animate([
      { transform: "translateY(0)", filter: "blur(0)" },
      { filter: "blur(2.5px)", offset: 0.25 }, { filter: "blur(0)", offset: 0.7 },
      { transform: `translateY(${-last * h - h * 0.13}px)`, offset: 0.93, easing: "ease-out" },
      { transform: `translateY(${-last * h}px)`, filter: "blur(0)" },
    ], { duration: ms, easing: "cubic-bezier(.2,.55,.3,1)" });
    run.onfinish = () => { setResting(true); playSound("tap"); stop.current(); };
    return () => { run.onfinish = null; run.cancel(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spin]);
  return (
    <div className={s.reel}>
      <span className={s.label}>{label}</span>
      <div ref={win} className={s.window}>
        <div ref={strip} className={s.strip} style={{ transform: `translateY(calc(var(--h) * ${-last}))` }}>{cards.map((c, i) => <div key={i} className={`${s.card} ${i === last && resting && spin ? s.stopped : ""}`} aria-hidden={i !== last}>{c}</div>)}</div>
      </div>
    </div>
  );
}

const Waiting = ({ text }: { text: string }) => <span className={s.waiting}>{text}</span>;
export function Machine({ spin, people, topics, twists, still, onDone, children }: { spin: Spin | null; people: Persona[]; topics: PitchTopic[]; twists: Twist[]; /** Reduced motion: show the result at once. */ still: boolean; onDone: () => void; /** The button under the reels. */ children: ReactNode }) {
  const from = useRef<Spin | null>(null), strips = useRef<{ id: number; a: ReactNode[]; b: ReactNode[]; c: ReactNode[] }>({ id: 0, a: [<Waiting key="w" text="Who will listen?" />], b: [<Waiting key="w" text="What will you pitch?" />], c: [<Waiting key="w" text="And the twist?" />] });
  if (spin && spin.id !== strips.current.id) {
    const old = from.current, name = (x: { name: string }) => <strong>{x.name}</strong>, more = <T,>(xs: T[], n: number, f: (x: T) => ReactNode) => Array.from({ length: Math.ceil(n / xs.length) }, () => sample(xs, xs.length)).flat().slice(0, n).map(f);
    strips.current = {
      id: spin.id,
      a: [old ? <ClientCard p={old.client} /> : <Waiting text="Who will listen?" />, ...more(people, 12, (p) => <ClientCard p={p} />), <ClientCard key="end" p={spin.client} />],
      b: [old ? name(old.topic) : <Waiting text="What will you pitch?" />, ...more(topics, 17, name), name(spin.topic)],
      c: [old ? name(old.twist) : <Waiting text="And the twist?" />, ...more(twists, 23, name), name(spin.twist)],
    };
    from.current = spin;
  }
  const { a, b, c } = strips.current, id = spin?.id ?? 0;
  return (
    <div className={s.machine}>
      <div className={s.reels}>
        <Reel label="Client" spin={id} cards={a} ms={1500} still={still} onStop={() => {}} />
        <Reel label="Topic" spin={id} cards={b} ms={2150} still={still} onStop={() => {}} />
        <Reel label="Twist" spin={id} cards={c} ms={2800} still={still} onStop={onDone} />
      </div>
      <div className={s.lever}>{children}</div>
    </div>
  );
}
