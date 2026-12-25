"use client";
import { Animal, type Mood } from "@/components/art/Animal";
import { clock } from "@/components/talk/TalkBox";
import s from "./speaking.module.css";

/** A long-jump pit where distance is time. Old jumps stay in the sand; the flag marks the best one. */
export function SandPit({ seconds, best, past, flying, landed, mood = "happy" }: { seconds: number; best: number; past: number[]; /** Speaking right now. */ flying?: boolean; /** The run is over: Kooka has touched down. */ landed?: boolean; mood?: Mood }) {
  const full = Math.max(45, best * 1.25, seconds * 1.12), at = (sec: number) => `${9 + (Math.min(sec, full) / full) * 83}%`;
  const step = full > 150 ? 60 : full > 75 ? 30 : full > 45 ? 15 : 10;
  const ticks = Array.from({ length: Math.floor(full / step) + 1 }, (_, i) => i * step);
  return (
    <div className={s.pit} role="img" aria-label={`${clock(seconds)} without a filler.${best ? ` Your best is ${clock(best)}.` : ""}`}>
      <div className={s.air}><div className={`${s.jumper} ${landed ? s.landed : flying ? s.fly : ""}`} style={{ left: at(seconds) }}><Animal name="kookaburra" size={68} mood={mood} /></div></div>
      {best > 0 && <div className={`${s.flag} ${best / full > 0.62 ? s.flagLeft : ""}`} style={{ left: at(best) }}><span>Best {clock(best)}</span></div>}
      <div className={s.sand}><div className={s.trail} style={{ width: at(seconds) }} />{past.map((x, i) => <i key={i} className={s.dent} style={{ left: at(x) }} />)}</div>
      {ticks.map((t) => <span key={t} className={s.tickMark} style={{ left: at(t) }}>{clock(t)}</span>)}
    </div>
  );
}
