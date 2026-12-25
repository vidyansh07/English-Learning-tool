"use client";
/** Shared building blocks. Use these before writing new ones. */
import Link from "next/link";
import { useEffect, useId, useRef, type ButtonHTMLAttributes, type CSSProperties, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";
import { speak, stopSpeaking } from "@/lib/speech/tts";
import { useStore } from "@/store/store";
import { Icon, type IconName } from "./icons";
import s from "./ui.module.css";

import { tone, type Colour } from "./tone";

export { Icon, tone, type Colour };
const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

interface Look { colour?: Colour | "quiet" | "plain"; size?: "small" | "big"; wide?: boolean; icon?: IconName; iconEnd?: IconName }
const look = (l: Look, extra?: string) => cx(s.btn, l.colour && l.colour !== "lagoon" && s[l.colour], l.size && s[l.size], l.wide && s.wide, extra);
export function Button({ colour, size, wide, icon, iconEnd, className, children, type = "button", ...rest }: Look & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type={type} className={look({ colour, size, wide }, className)} {...rest}>{icon && <Icon name={icon} />}{children}{iconEnd && <Icon name={iconEnd} />}</button>;
}
export function LinkButton({ colour, size, wide, icon, iconEnd, className, children, href, ...rest }: Look & { href: string; className?: string; children: ReactNode; onClick?: () => void }) {
  return <Link href={href} className={look({ colour, size, wide }, className)} {...rest}>{icon && <Icon name={icon} />}{children}{iconEnd && <Icon name={iconEnd} />}</Link>;
}
/** Icon-only button. `label` is required: it is what screen readers say. */
export function IconButton({ name, label, size = 22, className, ...rest }: { name: IconName; label: string; size?: number } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={cx(s.iconBtn, className)} aria-label={label} title={label} {...rest}><Icon name={name} size={size} /></button>;
}

export function Card({ children, href, className, style, as: As = "section" }: { children: ReactNode; href?: string; className?: string; style?: CSSProperties; as?: "section" | "article" | "div" | "li" }) {
  if (href) return <Link href={href} className={cx(s.card, s.cardLink, className)} style={style}>{children}</Link>;
  return <As className={cx(s.card, className)} style={style}>{children}</As>;
}
export function Bubble({ children, tail = "left", className, style }: { children: ReactNode; tail?: "left" | "right" | "down" | "none"; className?: string; style?: CSSProperties }) {
  return <div className={cx(s.bubble, tail === "left" && s.tailLeft, tail === "right" && s.tailRight, tail === "down" && s.tailDown, className)} style={style}>{children}</div>;
}
export function Bar({ value, max = 1, colour = "lagoon", label }: { value: number; max?: number; colour?: Colour; label: string }) {
  const p = Math.min(1, Math.max(0, max ? value / max : 0));
  return <div className={s.bar} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p * 100)} style={tone(colour)}><div className={s.barFill} style={{ width: `${p * 100}%` }} /></div>;
}
export function Chip({ children, colour, icon, className }: { children: ReactNode; colour?: Colour; icon?: IconName; className?: string }) {
  return <span className={cx(s.chip, className)} style={colour && tone(colour)}>{icon && <Icon name={icon} size={16} />}{children}</span>;
}
/** A chip you can press, for filters. */
export function ChipButton({ on, children, ...rest }: { on?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={s.chip} aria-pressed={on} {...rest}>{children}</button>;
}
export function Stars({ n, of = 3, size = 20 }: { n: number; of?: number; size?: number }) {
  return <span className={s.stars} role="img" aria-label={`${n} of ${of} stars`}>{Array.from({ length: of }, (_, i) => <Icon key={i} name="star" size={size} className={i < n ? s.starOn : undefined} />)}</span>;
}

export function Field({ label, hint, ...rest }: { label: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return <div className={s.field}><label htmlFor={id}>{label}</label><input id={id} className={s.input} aria-describedby={hint ? `${id}h` : undefined} autoComplete="off" {...rest} />{hint && <span id={`${id}h`} className={s.hint}>{hint}</span>}</div>;
}
export function TextArea({ label, hint, ...rest }: { label: string; hint?: string } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return <div className={s.field}><label htmlFor={id}>{label}</label><textarea id={id} className={s.input} aria-describedby={hint ? `${id}h` : undefined} {...rest} />{hint && <span id={`${id}h`} className={s.hint}>{hint}</span>}</div>;
}
export function Toggle({ label, hint, on, onChange }: { label: string; hint?: string; on: boolean; onChange: (v: boolean) => void }) {
  return <button type="button" role="switch" aria-checked={on} className={s.toggle} onClick={() => onChange(!on)}><span><span className={s.label}>{label}</span>{hint && <span className={s.hint} style={{ display: "block" }}>{hint}</span>}</span><span className={s.knob} /></button>;
}
export function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return <div className={s.seg} role="group" aria-label={label}>{options.map((o) => <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.label}</button>)}</div>;
}

/** Modal built on <dialog>: Escape, focus trap and return of focus are handled by the browser. */
export function Sheet({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return <dialog ref={ref} className={s.sheet} aria-label={label} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }}>{open && children}</dialog>;
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return <div className={s.empty}><h3>{title}</h3>{children && <p className="muted">{children}</p>}{action}</div>;
}
export function Skeleton({ h = 120 }: { h?: number }) { return <div className={s.skeleton} style={{ height: h }} aria-hidden="true" />; }
export function Notice({ children, colour = "wattle", icon = "info" }: { children: ReactNode; colour?: Colour; icon?: IconName }) {
  return <div className={s.notice} style={tone(colour)}><Icon name={icon} /><div className="grow">{children}</div></div>;
}
export function PageHead({ title, children, back }: { title: string; children?: ReactNode; back?: { href: string; label: string } }) {
  return <header className={s.pageHead}>{back && <Link href={back.href} className={s.back}><Icon name="back" size={18} />{back.label}</Link>}<h1>{title}</h1>{children && <p className="muted">{children}</p>}</header>;
}

/** Play a text in the learner's chosen Australian voice; `slow` adds a slow button. */
export function SayButton({ text, label = "Listen", slow, size }: { text: string; label?: string; slow?: boolean; size?: number }) {
  const rate = useStore((st) => st.settings.value.rate), mine = useRef(0);
  // Leaving the screen stops this button's own voice, not one that something else started.
  useEffect(() => () => { if (mine.current) stopSpeaking(); }, []);
  const play = (r?: number) => { mine.current++; const n = mine.current; void speak(text, r ? { rate: r } : {}).then(() => { if (mine.current === n) mine.current = 0; }); };
  return <span style={{ display: "inline-flex" }}><IconButton name="volume" label={`${label}: ${text.length > 60 ? "play" : text}`} size={size} onClick={() => play()} />{slow && <IconButton name="turtle" label="Play slowly" size={size} onClick={() => play(Math.max(0.5, rate * 0.65))} />}</span>;
}
/** Heart button for words, phrases and blueprints. Shows in Library → Saved. */
export function SaveButton({ id, what }: { id: string; what: string }) {
  const on = useStore((st) => (st.saved[id] ?? 0) > 0), toggle = useStore((st) => st.toggleSaved);
  return <IconButton name="heart" label={`Save ${what}`} aria-pressed={on} onClick={() => toggle(id)} />;
}
/** Hindi gloss. Hidden when the learner turns Hindi hints off. */
export function Hindi({ children }: { children: ReactNode }) {
  const show = useStore((st) => !st.ready || st.settings.value.hindi);
  return show ? <span lang="hi" className="muted">{children}</span> : null;
}
