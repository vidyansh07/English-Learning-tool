"use client";
/** One card you can throw. Position lives in refs and is painted straight to the element, so dragging never waits for React. */
import { useCallback, useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import type { Side } from "./swipe-decks";
import s from "./swipe.module.css";

interface Props {
  /** 0 = top card, 1 and 2 = waiting behind it. */
  depth: number;
  /** Set when the card has been answered: it flies out to this side. */
  exit?: Side;
  /** Bounce back and shake. Changes on every wrong answer. */
  shake: number;
  /** After a miss only the right side is open. */
  only?: Side;
  calm: boolean;
  left: string;
  right: string;
  onThrow: (side: Side) => void;
  onGone: () => void;
  children: ReactNode;
}
const STIFF = 420, DAMP = 26;

export function SwipeCard({ depth, exit, shake, only, calm, left, right, onThrow, onGone, children }: Props) {
  const el = useRef<HTMLDivElement>(null), p = useRef({ x: 0, y: 0, vx: 0, vy: 0, turn: 1, raf: 0, held: false, px: 0, py: 0, t: 0 });
  const reach = () => Math.min(118, (el.current?.offsetWidth ?? 300) * 0.32);
  const paint = useCallback(() => {
    const c = p.current, e = el.current;
    if (!e) return;
    e.style.transform = `translate3d(${c.x}px, ${c.y}px, 0) rotate(${c.x * 0.05 * c.turn}deg)`;
    const lean = Math.max(-1, Math.min(1, c.x / reach()));
    e.style.setProperty("--left", String(Math.max(0, -lean))); e.style.setProperty("--right", String(Math.max(0, lean)));
    e.closest<HTMLElement>("[data-stage]")?.style.setProperty("--lean", String(lean));
  }, []);
  const settle = useCallback(() => {
    const c = p.current;
    cancelAnimationFrame(c.raf);
    let before = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.032, (now - before) / 1000); before = now;
      c.vx += (-STIFF * c.x - DAMP * c.vx) * dt; c.vy += (-STIFF * c.y - DAMP * c.vy) * dt;
      c.x += c.vx * dt; c.y += c.vy * dt;
      if (Math.abs(c.x) + Math.abs(c.y) < 0.4 && Math.abs(c.vx) + Math.abs(c.vy) < 8) { c.x = c.y = c.vx = c.vy = 0; paint(); return; }
      paint();
      c.raf = requestAnimationFrame(step);
    };
    c.raf = requestAnimationFrame(step);
  }, [paint]);
  useEffect(() => { const c = p.current; return () => cancelAnimationFrame(c.raf); }, []);

  const down = (e: React.PointerEvent) => {
    if (depth || exit || (e.pointerType === "mouse" && e.button)) return;
    const c = p.current, box = el.current!.getBoundingClientRect();
    cancelAnimationFrame(c.raf);
    Object.assign(c, { held: true, px: e.clientX - c.x, py: e.clientY - c.y, vx: 0, vy: 0, t: e.timeStamp, turn: e.clientY > box.top + box.height * 0.6 ? -1 : 1 }); // holding the bottom turns it the other way
    el.current!.setPointerCapture(e.pointerId);
    el.current!.dataset.held = "";
  };
  const drag = (e: React.PointerEvent) => {
    const c = p.current;
    if (!c.held) return;
    const x = e.clientX - c.px, y = (e.clientY - c.py) * 0.7, dt = Math.max(1, e.timeStamp - c.t) / 1000;
    c.vx = c.vx * 0.6 + ((x - c.x) / dt) * 0.4; c.vy = c.vy * 0.6 + ((y - c.y) / dt) * 0.4;
    c.x = x; c.y = y; c.t = e.timeStamp;
    paint();
  };
  const drop = (e: React.PointerEvent) => {
    const c = p.current;
    if (!c.held) return;
    c.held = false; delete el.current!.dataset.held;
    if (e.timeStamp - c.t > 90) c.vx = c.vy = 0; // the finger stopped before letting go
    const goal = c.x + c.vx * 0.16, side: Side = goal > 0 ? "right" : "left";
    if (e.type === "pointerup" && Math.abs(goal) > reach() && (!only || side === only)) onThrow(side); else settle();
  };

  useLayoutEffect(() => {
    if (!shake) return;
    settle();
    if (calm) return;
    const a = el.current!.parentElement!.animate([{ transform: "none" }, { transform: "translateX(-9px)" }, { transform: "translateX(8px)" }, { transform: "translateX(-4px)" }, { transform: "none" }], { duration: 340, easing: "ease-out" });
    return () => a.cancel();
  }, [shake, calm, settle]);

  const gone = useRef(onGone);
  gone.current = onGone;
  useLayoutEffect(() => {
    if (!exit) return;
    const c = p.current, e = el.current!, dir = exit === "right" ? 1 : -1;
    cancelAnimationFrame(c.raf);
    e.closest<HTMLElement>("[data-stage]")?.style.setProperty("--lean", "0");
    e.style.setProperty(`--${exit}`, "1");
    const speed = Math.max(1500, Math.abs(c.vx)), far = window.innerWidth / 2 + e.offsetWidth * 0.8, ms = Math.min(420, Math.max(190, ((far - c.x * dir) / speed) * 1000));
    const from = `translate3d(${c.x}px, ${c.y}px, 0) rotate(${c.x * 0.05 * c.turn}deg)`, to = `translate3d(${dir * far}px, ${c.y + Math.max(-260, Math.min(320, c.vy * 0.3 + 40))}px, 0) rotate(${dir * 24 * c.turn}deg)`;
    const a = calm ? e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: "forwards" }) : e.animate([{ transform: from }, { transform: to }], { duration: ms, easing: Math.abs(c.vx) > 300 ? "linear" : "cubic-bezier(0.5, 0, 0.9, 0.6)", fill: "forwards" });
    let on = true;
    a.finished.then(() => { if (on) gone.current(); }, () => {});
    return () => { on = false; a.cancel(); };
  }, [exit, calm]);

  return (
    <div className={s.slot} data-depth={exit ? "out" : depth} aria-hidden={depth > 0 || Boolean(exit) || undefined}>
      <div ref={el} className={s.card} onPointerDown={down} onPointerMove={drag} onPointerUp={drop} onPointerCancel={drop}>
        <span className={`${s.stamp} ${s.stampLeft}`} aria-hidden="true">{left}</span>
        <span className={`${s.stamp} ${s.stampRight}`} aria-hidden="true">{right}</span>
        {children}
      </div>
    </div>
  );
}
