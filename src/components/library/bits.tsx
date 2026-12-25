"use client";
/** Small pieces shared by the library lists. */
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/icons";
import { strength, type CardState, type Strength } from "@/engine/srs";
import c from "./common.module.css";

export function Find({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder: string }) {
  const id = useId();
  return <div className={c.find}><label htmlFor={id} className="sr">{label}</label><Icon name="search" /><input id={id} type="search" value={value} placeholder={placeholder} enterKeyHint="search" autoComplete="off" autoCapitalize="off" spellCheck={false} onChange={(e) => onChange(e.target.value)} /></div>;
}
export function Select({ label, value, options, onChange }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }) {
  return <span className={c.select} data-on={value !== options[0]!.value}><select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select><Icon name="down" size={18} /></span>;
}
/**
 * Filter state kept in the address bar, so Back returns to the same list. Render the third value anywhere:
 * it notices when a link changes the address while the page stays open (tapping Library in the tab bar clears the search).
 */
export function useUrlState<T extends Record<string, string>>(initial: T): [T, (p: Partial<T>) => void, ReactNode] {
  const [state, set] = useState(initial), first = useRef(initial), written = useRef<string | null>(null);
  const read = () => {
    const q = new URLSearchParams(window.location.search);
    written.current = window.location.search;
    set(Object.fromEntries(Object.entries(first.current).map(([k, v]) => [k, q.get(k) ?? v])) as T);
  };
  useLayoutEffect(() => { if (window.location.search) read(); else written.current = ""; }, []);
  const update = (p: Partial<T>) => {
    const next = { ...state, ...p }, q = new URLSearchParams();
    for (const [k, v] of Object.entries(next)) if (v !== first.current[k]) q.set(k, v);
    set(next);
    const query = q.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
    written.current = window.location.search;
  };
  return [state, update, <Suspense key="address" fallback={null}><Address onChange={() => { if (written.current !== null && window.location.search !== written.current) read(); }} /></Suspense>];
}
function Address({ onChange }: { onChange: () => void }) {
  const q = useSearchParams(), told = useRef(onChange);
  told.current = onChange;
  useEffect(() => told.current(), [q]);
  return null;
}

/** One memory level for a word: the average of the question types you have met. */
export function overallStrength(cards: Record<string, CardState>, id: string, facets: string[]): Strength {
  const levels = facets.map((f) => cards[`${id}:${f}`]).filter(Boolean).map((x) => ({ new: 0, learning: 1, growing: 2, locked: 3 })[strength(x)]);
  if (!levels.length) return "new";
  return (["learning", "learning", "growing", "locked"] as const)[Math.round(levels.reduce<number>((a, b) => a + b, 0) / levels.length)]!;
}
export const WORD_FACETS = ["syn", "ant", "mean", "recall", "multi", "ladder", "say"];

export function Count({ children }: { children: ReactNode }) { return <p className={c.count} aria-live="polite">{children}</p>; }
