"use client";
/** passage: a client email with its small words missing. Choose a gap, then press a key; the next gap opens by itself. */
import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Icon } from "@/components/ui";
import { capital } from "@/engine/text";
import { Key, cx, showOption, useKeys, useNumberKeys, type ViewProps } from "../parts";
import s from "../exercise.module.css";

const OPTIONS = ["a", "an", "the", "–"];
/** About one line of the text: the words around the gap have to be readable too. */
const LINE = 44;
/** The next gap opens by itself, so the page has to move with it: the open gap stays between the top of the screen and the keys. */
function useInSight(now: number, on: boolean) {
  const slot = useRef<HTMLButtonElement>(null), dock = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!on) return;
    // One frame later, because every new question first goes back to the top of the page.
    const f = requestAnimationFrame(() => {
      const a = slot.current?.getBoundingClientRect(), keys = dock.current?.getBoundingClientRect().top;
      if (!a || keys === undefined || (a.top >= LINE && a.bottom + LINE <= keys)) return;
      window.scrollBy({ top: (a.top + a.bottom - keys) / 2, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    });
    return () => cancelAnimationFrame(f);
  }, [now, on]);
  return { slot, dock };
}

export function PassageView({ ex, commit, locked }: ViewProps<"passage">) {
  const parts = useMemo(() => {
    let no = 0, before = "";
    return ex.parts.map((p) => {
      if ("text" in p) { before = p.text; return { text: p.text }; }
      const starts = no === 0 && !before ? true : /(^|[.!?:]["')]?\s+|\n\s*)$/.test(before) && before !== ""; // a sentence starts here, so show a capital letter
      before = "x";
      return { ...p, no: no++, starts };
    });
  }, [ex.parts]);
  const gaps = parts.filter((p): p is Extract<typeof p, { no: number }> => "no" in p && p.no !== undefined);
  const [given, setGiven] = useState<Record<number, string>>({}), [now, setNow] = useState(0);
  const { slot, dock } = useInSight(now, !locked);
  const full = gaps.every((g) => given[g.no]), okay = (i: number) => given[i] === gaps[i]!.answer.toLowerCase();
  const put = (o: string) => {
    if (locked) return;
    const next = { ...given, [now]: o };
    setGiven(next);
    const after = [...gaps.keys()].map((k) => (now + 1 + k) % gaps.length).find((k) => !next[k]);
    if (after !== undefined) setNow(after);
  };
  const check = () => { if (full) commit(gaps.filter((g) => okay(g.no)).length / gaps.length, gaps.map((g) => given[g.no]).join(" ")); };
  useNumberKeys(4, (i) => put(OPTIONS[i]!), !locked);
  useKeys((e) => {
    if (e.key === "Enter" && full) { e.preventDefault(); check(); }
    else if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); setNow((n) => (n + (e.key === "ArrowRight" ? 1 : gaps.length - 1)) % gaps.length); }
  }, !locked);
  const show = (o: string, starts: boolean) => (o === "–" ? <span className={s.nothing}>nothing</span> : starts ? capital(o) : o);
  return (
    <>
      <div className={s.paper} style={{ animation: "rise 0.28s both" }}>
        <h3 style={{ marginBottom: 6 }}>{ex.title}</h3>
        <p className={s.passage}>{parts.map((p, i) => {
          if (!("no" in p) || p.no === undefined) return <span key={i}>{(p as { text: string }).text}</span>;
          const mine = given[p.no], ok = okay(p.no);
          return <button key={i} ref={now === p.no ? slot : undefined} type="button" disabled={locked} aria-pressed={!locked && now === p.no} aria-label={`Gap ${p.no + 1}: ${mine ? showOption(mine) : "empty"}${locked ? (ok ? ", right" : `, should be ${showOption(p.answer)}`) : ""}`} className={cx(s.slot, mine && s.slotFull, !locked && now === p.no && s.slotNow, locked && (ok ? s.isRight : s.isWrong))} onClick={() => setNow(p.no)}>{mine ? (locked && !ok ? <><del>{show(mine, p.starts)}</del> {show(p.answer.toLowerCase(), p.starts)}</> : show(mine, p.starts)) : locked ? show(p.answer.toLowerCase(), p.starts) : <span className="num" style={{ color: "var(--ink-2)" }}>{p.no + 1}</span>}</button>;
        })}</p>
      </div>
      {locked ? (
        <div className={s.reasons}>
          <h3>Why each gap works that way</h3>
          {gaps.map((g) => { const ok = okay(g.no); return <div key={g.no} className={s.reason}><span className={cx(s.reasonNo, ok ? s.isRight : s.isWrong)}><Icon name={ok ? "check" : "x"} size={18} /></span><p><strong>{capital(showOption(g.answer.toLowerCase()))}</strong>{!ok && given[g.no] && <span className="muted"> (you chose {showOption(given[g.no]!)})</span>}. {g.reason}</p></div>; })}
        </div>
      ) : (
        <div ref={dock} className={cx(s.dock, s.passageDock)}>
          <p className="center muted small num" aria-live="polite">Gap {now + 1} of {gaps.length}</p>
          <div className={cx(s.keys, s.four)}>{OPTIONS.map((o, i) => <Key key={o} n={i + 1} state={given[now] === o ? "picked" : "idle"} className={o === "–" ? s.nothingKey : undefined} onClick={() => put(o)}>{showOption(o)}</Key>)}</div>
          <Button size="big" wide disabled={!full} onClick={check}>Check</Button>
        </div>
      )}
    </>
  );
}
