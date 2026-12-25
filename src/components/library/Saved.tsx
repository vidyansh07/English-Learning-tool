"use client";
/** Everything the learner saved with a heart, grouped by shelf. */
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Button, Icon, Notice, SaveButton, Skeleton } from "@/components/ui";
import { loadPacks, type Library } from "@/content/load";
import type { PackName } from "@/content/schema";
import { useFacts } from "@/lib/useFacts";
import { useReady, useStore } from "@/store/store";
import { entriesOf, KIND_LIST, KINDS, kindOf, type Entry, type Kind } from "./entries";
import s from "./library.module.css";

const FIRST = 8;
/** Saved ids, newest first. */
export function useSavedIds(): string[] {
  const saved = useStore((st) => st.saved);
  return useMemo(() => Object.entries(saved).filter(([, t]) => t > 0).sort((a, b) => b[1] - a[1]).map(([id]) => id), [saved]);
}
export function Saved() {
  const ready = useReady(), profile = useFacts(), live = useSavedIds();
  // Keep a removed item on the page until you leave, so a wrong tap can be undone.
  const [seen, setSeen] = useState<string[]>([]);
  useEffect(() => { setSeen((old) => { const extra = live.filter((id) => !old.includes(id)); return extra.length ? [...extra, ...old] : old; }); }, [live]);
  const kinds = useMemo(() => KIND_LIST.filter((k) => seen.some((id) => kindOf(id) === k)), [seen]);
  const [lib, setLib] = useState<Library>({}), [failed, setFailed] = useState(false), [all, setAll] = useState(false), [n, setN] = useState(0);
  const key = kinds.map((k) => KINDS[k].pack).join();
  useEffect(() => {
    if (!key) return;
    let on = true;
    setFailed(false);
    loadPacks(key.split(",") as PackName[]).then((l) => { if (on) setLib(l as Library); }, () => { if (on) setFailed(true); });
    return () => { on = false; };
  }, [key, n]);
  const found = useMemo(() => new Map<string, Entry>(kinds.flatMap((k) => entriesOf(k, lib, profile)).map((e) => [e.id, e])), [kinds, lib, profile]);
  const groups = useMemo(() => {
    let left = all ? Infinity : FIRST;
    return kinds.map((k): [Kind, Entry[]] => { const list = seen.map((id) => found.get(id)).filter((e): e is Entry => e?.kind === k).slice(0, left); left -= list.length; return [k, list]; }).filter(([, l]) => l.length);
  }, [kinds, found, seen, all]);
  const total = seen.filter((id) => found.has(id)).length, saved = live.filter((id) => found.has(id)).length;
  const loading = kinds.some((k) => !lib[KINDS[k].pack]);

  return (
    <section className={s.notebook} id="saved" aria-labelledby="saved-title">
      <h2 id="saved-title"><Icon name="heart" />Saved{saved > 0 && <span className="muted num">{saved}</span>}</h2>
      {!ready || (loading && !failed && seen.length > 0) ? <div className="stack-s" style={{ marginTop: 14 }}><Skeleton h={52} /><Skeleton h={52} /><Skeleton h={52} /></div>
        : failed ? <div style={{ marginTop: 14 }}><Notice icon="cloud">Your saved list did not load. Check your internet.</Notice><Button size="small" colour="quiet" onClick={() => setN(n + 1)} style={{ marginTop: 12 }}>Try again</Button></div>
        : !seen.length ? <p className="muted" style={{ marginTop: 6 }}>Tap the heart on any word, phrase or blueprint. It will wait for you here, ready before your next call.</p>
        : <>
          {groups.map(([k, list]) => <div key={k}><h3>{KINDS[k].many}</h3><ul>{list.map((e) => <li key={e.id} className={s.item}><Link href={e.href}><strong>{e.title}</strong><span className={s.clamp}>{e.sub}</span></Link><SaveButton id={e.id} what={e.title} /></li>)}</ul></div>)}
          {!all && total > FIRST && <Button size="small" colour="quiet" wide onClick={() => setAll(true)} style={{ marginTop: 14 }}>Show all {total}</Button>}
        </>}
    </section>
  );
}
