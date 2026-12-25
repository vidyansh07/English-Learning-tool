"use client";
import { useEffect, useRef, type CSSProperties } from "react";
import { Animal, type Mood } from "@/components/art/Animal";
import { Button, Icon, IconButton, SaveButton } from "@/components/ui";
import { clock } from "@/components/games/quick/hooks";
import type { Line } from "./sets";
import type { Phase, Player } from "./usePlayer";
import s from "./listen.module.css";

const NOW: Record<Phase, string> = { idle: "Ready", listen: "Listen", turn: "Your turn", again: "Listen again", rest: "Good. Next one", done: "Finished" };
const FACE: Record<Phase, Mood> = { idle: "calm", listen: "happy", turn: "calm", again: "happy", rest: "calm", done: "happy" };

export function PlayerPanel({ player: p, title, lines, loop, hindi, sleep }: { player: Player; title: string; lines: Line[]; loop: boolean; hindi: boolean; sleep: number }) {
  const line = lines[p.index], n = lines.length, done = p.phase === "done", minutes = Math.max(1, Math.round(p.played / 60e3)), panel = useRef<HTMLElement>(null);
  // Small screens: bring the whole player into view when it starts.
  useEffect(() => { const e = panel.current; if (p.playing && e && window.innerWidth < 960) { const r = e.getBoundingClientRect(); if (r.bottom > window.innerHeight - 74 || r.top < 60) e.scrollIntoView({ block: "start", behavior: "smooth" }); } }, [p.playing]);
  return (
    <section ref={panel} className={s.panel} data-phase={p.phase} aria-label="Player">
      <div className={s.top}><h2>{title}</h2><p className="num">{done ? `${n} lines` : `Line ${p.index + 1} of ${n}`}</p></div>
      <Fan total={n} at={done ? n : p.index} live={p.playing}><Animal name="lyrebird" mood={FACE[p.phase]} size={128} title="Lyra, your listening coach" /></Fan>
      <p className={s.now} key={p.phase}>{p.phase === "idle" && p.played > 0 ? "Paused" : NOW[p.phase]}</p>
      <div className={s.turn} aria-hidden="true">{p.phase === "turn" && <span key={p.index} style={{ animationDuration: `${p.turnMs}ms` } as CSSProperties} />}</div>
      {done ? (
        <div className={s.line}><p className={s.big}>You went through {n} lines{p.played >= 60e3 ? ` in about ${minutes} ${minutes === 1 ? "minute" : "minutes"}` : ""}.</p><p className="muted">Pick one line now and say it without the voice.</p></div>
      ) : line && (
        <div className={s.line}>
          <p className={`${s.big} ${line.text.length > 90 ? s.small : ""}`}>{line.text}</p>
          {hindi && line.hindi && <p lang="hi" className="muted">{line.hindi}</p>}
          {line.note && <p className={s.note}>{line.note}</p>}
          {/^(ph|au|h|w|t|up)-/.test(line.id) && <span className={s.keep}><SaveButton id={line.id} what="this line" /></span>}
        </div>)}
      <div className={s.buttons}>
        {done ? <Button size="big" colour="wattle" icon="refresh" onClick={p.restart}>Play it again</Button> : <>
          <IconButton name="back" label="Previous line" size={28} className={s.side} onClick={p.previous} />
          <button type="button" className={s.play} onClick={p.playing ? p.pause : p.play} aria-label={p.playing ? "Pause" : "Play"}><Icon name={p.playing ? "pause" : "play"} size={42} fill={p.playing ? "none" : "currentColor"} /></button>
          <IconButton name="arrow" label="Next line" size={28} className={s.side} onClick={p.next} />
        </>}
      </div>
      <p className={`${s.clock} num`}>{p.slept ? "The sleep timer stopped it. Press play to go on." : <>{clock(p.played / 1000)} played{sleep > 0 && `, stops at ${sleep}:00`}{loop && sleep === 0 && ", plays until you stop it"}</>}</p>
    </section>
  );
}

/** Lyra's tail is the progress bar: it fills feather by feather. */
function Fan({ total, at, live, children }: { total: number; at: number; live: boolean; children: React.ReactNode }) {
  const feathers = 13, lit = (at / Math.max(1, total)) * feathers;
  return (
    <div className={s.fan} role="progressbar" aria-label="Lines played" aria-valuemin={0} aria-valuemax={total} aria-valuenow={at}>
      <svg viewBox="0 0 320 172" aria-hidden="true">
        {Array.from({ length: feathers }, (_, i) => { const a = -86 + (172 * i) / (feathers - 1), on = i < Math.floor(lit), now = i === Math.floor(lit) && at < total; return <g key={i} transform={`rotate(${a} 160 168)`} className={on ? s.on : now ? (live ? s.nowLive : s.nowStill) : s.off}><path d="M160 86c-7-16-9-40 0-74 9 34 7 58 0 74z" /></g>; })}
      </svg>
      <div className={s.bird}>{children}</div>
    </div>
  );
}
