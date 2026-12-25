"use client";
/** A short burst of golden wattle and gum leaves over the whole screen. Mount it to play it once; it removes itself. */
import { useEffect } from "react";

const SECONDS = 1.6, GRAVITY = 1500;
interface Bit { sprite: HTMLCanvasElement; x: number; y: number; vx: number; vy: number; turn: number; spin: number; sway: number; drag: number; size: number; wait: number }

/** Draws one shape once, so that each frame only copies pictures. */
function sprite(size: number, scale: number, paint: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement("canvas");
  el.width = el.height = Math.ceil(size * scale);
  const c = el.getContext("2d");
  if (c) { c.scale(scale, scale); c.translate(size / 2, size / 2); paint(c); }
  return el;
}
const dot = (c: CanvasRenderingContext2D, x: number, y: number, r: number) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
function wattleBall(base: string, light: string, deep: string, scale: number) {
  return sprite(32, scale, (c) => {
    c.fillStyle = base; dot(c, 0, 0, 10.5);
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; dot(c, Math.cos(a) * 11.5, Math.sin(a) * 11.5, i % 2 ? 1.9 : 2.5); }
    c.globalAlpha = 0.4; c.fillStyle = deep; for (const [x, y] of [[4, 5], [-2, 7], [7, 0], [1, 2]]) dot(c, x, y, 1.4);
    c.globalAlpha = 0.85; c.fillStyle = light; for (const [x, y] of [[-5, -4], [0, -7], [-7, 1], [-2, -1], [4, -4]]) dot(c, x, y, 1.6);
  });
}
function gumLeaf(fill: string, rib: string, scale: number) {
  return sprite(52, scale, (c) => {
    c.fillStyle = fill; c.beginPath(); c.moveTo(-3, -24); c.bezierCurveTo(10, -14, 12, 8, -2, 24); c.bezierCurveTo(-9, 8, -10, -12, -3, -24); c.fill();
    c.strokeStyle = rib; c.lineWidth = 1.6; c.lineCap = "round"; c.beginPath(); c.moveTo(-2, -18); c.quadraticCurveTo(5, 0, -1, 17); c.stroke();
  });
}

function burst(): () => void {
  const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  const scale = Math.min(2, window.devicePixelRatio || 1), W = window.innerWidth, H = window.innerHeight;
  canvas.width = W * scale; canvas.height = H * scale;
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, { position: "fixed", inset: "0", width: "100%", height: "100%", pointerEvents: "none", zIndex: "999" });
  const css = getComputedStyle(document.documentElement), token = (name: string) => css.getPropertyValue(name).trim() || "#ffc62e";
  const balls = [wattleBall(token("--wattle"), "#fff3c2", "#b97700", scale), wattleBall("#f5ae1c", "#ffe08a", "#8f5a00", scale)];
  const leaves = [gumLeaf(token("--gum"), token("--gum-tint"), scale), gumLeaf("#7fb58a", "#4c8a5d", scale)];

  // Two throws, one from each side, aimed to cross above the middle of the screen.
  const count = Math.round(Math.min(110, 44 + W / 22)), rnd = (a: number, b: number) => a + Math.random() * (b - a);
  const reach = Math.sqrt(2 * GRAVITY * H * 0.78);
  const bits: Bit[] = Array.from({ length: count }, (_, i) => {
    const left = i % 2 === 0, leaf = i % 5 < 2, power = rnd(0.5, 1);
    return {
      sprite: leaf ? leaves[(i >> 1) % 2] : balls[(i >> 2) % 2], size: leaf ? rnd(30, 50) : rnd(16, 34),
      x: left ? -12 : W + 12, y: H * rnd(0.7, 0.86), vx: (left ? 1 : -1) * rnd(0.18, 0.95) * Math.min(W, 1200) * 1.15, vy: -reach * power,
      turn: rnd(0, 6.3), spin: rnd(-7, 7) * (leaf ? 1 : 0.4), sway: rnd(0, 6.3), drag: leaf ? 1.5 : 0.7, wait: rnd(0, 0.16),
    };
  });
  document.body.append(canvas);

  let frame = 0, start = 0, last = 0;
  const draw = (now: number) => {
    start ||= now; last ||= now;
    const t = (now - start) / 1000, dt = Math.min(0.04, (now - last) / 1000);
    last = now;
    if (t >= SECONDS) { canvas.remove(); return; }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.globalAlpha = Math.min(1, (SECONDS - t) / 0.4);
    for (const b of bits) {
      if (t < b.wait) continue;
      const slow = Math.exp(-b.drag * dt);
      b.vx *= slow; b.vy = b.vy * slow + GRAVITY * dt; b.turn += b.spin * dt;
      b.x += b.vx * dt; b.y += b.vy * dt;
      const flat = b.drag > 1 ? 0.66 + 0.34 * Math.cos(t * 7 + b.sway) : 1; // leaves tumble
      ctx.setTransform(scale, 0, 0, scale, b.x * scale, b.y * scale);
      ctx.rotate(b.turn); ctx.scale(flat, 1);
      ctx.drawImage(b.sprite, -b.size / 2, -b.size / 2, b.size, b.size);
    }
    frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);
  return () => { cancelAnimationFrame(frame); canvas.remove(); };
}

export function Celebrate() {
  useEffect(() => { if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) return burst(); }, []);
  return null;
}
