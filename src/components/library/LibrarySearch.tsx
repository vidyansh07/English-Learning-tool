"use client";
/** One search box over every shelf. The packs load on first use, not with the page. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { CoachSays } from "@/components/art/CoachSays";
import { Button, ChipButton, Hindi, Icon, IconButton, Notice, Skeleton } from "@/components/ui";
import { loadPack, type Library } from "@/content/load";
import { useFacts } from "@/lib/useFacts";
import { Count, useUrlState } from "./bits";
import { entriesOf, KIND_LIST, KINDS, type Kind } from "./entries";
import { Marked } from "./Marked";
import { didYouMean, searchEntries } from "./search";
import c from "./common.module.css";
import s from "./library.module.css";

const TRY = ["good", "revenue", "a or an", "price"];
const PAGE = 24;

/** Every shelf we could load; `missing` counts shelves that failed (offline before they were ever opened). */
function useIndex(wanted: boolean) {
  const [lib, setLib] = useState<Library | null>(null), [missing, setMissing] = useState(0), [n, setN] = useState(0);
  const profile = useFacts();
  useEffect(() => {
    if (!wanted) return;
    let on = true;
    void Promise.allSettled(KIND_LIST.map((k) => loadPack(KINDS[k].pack).then((items) => [KINDS[k].pack, items] as const))).then((all) => {
      if (!on) return;
      const ok = all.filter((x) => x.status === "fulfilled").map((x) => x.value);
      setLib(Object.fromEntries(ok) as Library);
      setMissing(all.length - ok.length);
    });
    return () => { on = false; };
  }, [wanted, n]);
  const entries = useMemo(() => (lib ? KIND_LIST.flatMap((k) => entriesOf(k, lib, profile)) : null), [lib, profile]);
  return { entries, missing, retry: () => setN((x) => x + 1) };
}

export function LibrarySearch({ children }: { children: ReactNode }) {
  const [{ q, in: only }, update, address] = useUrlState({ q: "", in: "" });
  const [touched, setTouched] = useState(false), [more, setMore] = useState(1);
  const input = useRef<HTMLInputElement>(null), list = useRef<HTMLUListElement>(null), router = useRouter();
  const query = useDeferredValue(q.trim());
  const { entries, missing, retry } = useIndex(touched || q !== "");
  const hits = useMemo(() => (entries && query ? searchEntries(entries, query) : []), [entries, query]);
  const counts = useMemo(() => hits.reduce((m, h) => m.set(h.entry.kind, (m.get(h.entry.kind) ?? 0) + 1), new Map<Kind, number>()), [hits]);
  const kind = counts.has(only as Kind) ? (only as Kind) : null;
  const shown = kind ? hits.filter((h) => h.entry.kind === kind) : hits;
  const close = useMemo(() => (entries && query && !hits.length ? didYouMean(entries, query) : []), [entries, query, hits]);
  const search = (text: string) => { setMore(1); setTouched(true); update({ q: text, in: "" }); };

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !(e.target as HTMLElement).closest?.("input, textarea, select, dialog")) { e.preventDefault(); input.current?.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const links = () => [...(list.current?.querySelectorAll<HTMLAnchorElement>("a") ?? [])];
  const move = (e: KeyboardEvent) => {
    if (e.key === "Escape") { if (q) { e.preventDefault(); search(""); } input.current?.focus(); return; }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const all = links();
    if (!all.length) return;
    e.preventDefault();
    const i = all.indexOf(document.activeElement as HTMLAnchorElement), next = i + (e.key === "ArrowDown" ? 1 : -1);
    if (next < 0) input.current?.focus(); else all[Math.min(next, all.length - 1)]!.focus();
  };

  return (
    <div onKeyDown={move}>
      {address}
      <form role="search" onSubmit={(e) => { e.preventDefault(); if (shown[0]) router.push(shown[0].entry.href); }}>
        <div className={s.box}>
          <Icon name="search" size={26} />
          <input ref={input} type="search" aria-label="Search the library" aria-describedby="library-keys" placeholder="Search in English or हिंदी" value={q} enterKeyHint="search" autoComplete="off" autoCapitalize="off" spellCheck={false} onFocus={() => setTouched(true)} onChange={(e) => search(e.target.value)} />
          {q && <IconButton name="x" label="Clear search" onClick={() => { search(""); input.current?.focus(); }} style={{ marginRight: 8 }} />}
        </div>
        <p id="library-keys" className="sr">Use the arrow keys to move through the results. Enter opens the first one.</p>
      </form>
      {!q && <p className={s.try}>Try {TRY.map((t) => <button key={t} type="button" onClick={() => { search(t); input.current?.focus(); }}>{t}</button>)}</p>}
      {!q ? children : !entries ? <div className={s.results}><Skeleton h={76} /><Skeleton h={76} /><Skeleton h={76} /></div> : (
        <div className={s.results}>
          {missing > 0 && <Notice icon="cloud">Some shelves did not load. Check your internet, then <button type="button" onClick={retry} style={{ background: "none", border: 0, padding: 0, textDecoration: "underline" }}>try again</button>.</Notice>}
          {hits.length > 0 && <>
            <Count>{shown.length === 1 ? "1 result" : `${shown.length} results`}{kind ? ` in ${KINDS[kind].many.toLowerCase()}` : ""}</Count>
            {counts.size > 1 && <div className={s.kinds} role="group" aria-label="Show only">
              <ChipButton on={!kind} onClick={() => { setMore(1); update({ in: "" }); }}>All</ChipButton>
              {[...counts].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, n]) => <ChipButton key={k} on={kind === k} onClick={() => { setMore(1); update({ in: kind === k ? "" : k }); }}>{KINDS[k].many} <span className="num">{n}</span></ChipButton>)}
            </div>}
            <ul ref={list} className={s.hits}>
              {shown.slice(0, more * PAGE).map(({ entry: e }) => (
                <li key={e.id}><Link href={e.href} className={`${s.hit} ${s.best}`}>
                  <strong><Marked text={e.title} query={query} />{e.hindi && e.hindi.length < 24 && <Hindi>{" "}{e.hindi}</Hindi>}</strong>
                  <em>{e.insteadOf?.includes(query.toLowerCase()) ? <>Instead of <span className={c.strike}>{query.toLowerCase()}</span></> : KINDS[e.kind].one}</em>
                  <span className={s.clamp}><Marked text={e.sub} query={query} /></span>
                </Link></li>
              ))}
            </ul>
            {shown.length > more * PAGE && <Button colour="quiet" onClick={() => setMore(more + 1)}>Show more results</Button>}
          </>}
          {!hits.length && (
            <div role="status">
              <CoachSays coach="platy" mood="thinking"><p><strong>Nothing here for &ldquo;{query}&rdquo;.</strong></p>{close.length ? <p>Did you mean one of these?</p> : <p>Try one short word, a word you use too often, or the Hindi word.</p>}
                <div className="row-wrap" style={{ marginTop: 10 }}>{(close.length ? close : TRY).map((t) => <ChipButton key={t} onClick={() => { search(t); input.current?.focus(); }}>{t}</ChipButton>)}</div>
              </CoachSays>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
