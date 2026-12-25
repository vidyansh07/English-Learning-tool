"use client";
/** The whole road: sky, twelve hills, and a way back to where you are. */
import { useEffect, useRef, useState } from "react";
import { Animal } from "@/components/art/Animal";
import { coachAnimal } from "@/components/art/CoachSays";
import { Hills, WattleSprig } from "@/components/art/Scene";
import { count } from "@/components/progress/numbers";
import { Bar, Button, Icon, IconButton, Sheet, Skeleton } from "@/components/ui";
import { LESSONS, nextLesson, UNITS } from "@/engine/curriculum";
import { useReady, useStore } from "@/store/store";
import { StopSheet } from "./StopSheet";
import { UnitLand } from "./UnitLand";
import s from "./path.module.css";

export function PathMap() {
  const ready = useReady(), lessons = useStore((st) => st.lessons), [picked, setPicked] = useState<string | null>(null), [list, setList] = useState(false);
  const current = ready ? nextLesson(lessons)?.id : undefined, done = LESSONS.filter((l) => l.id in lessons).length;
  const map = useRef<HTMLDivElement>(null), [away, setAway] = useState<"up" | "down" | null>(null);
  const stop = (id: string) => map.current?.querySelector<HTMLElement>(`[data-stop="${id}"]`);

  // Open the page where the learner is, but leave the top of the page alone when the stop is already in view.
  useEffect(() => {
    if (!current) return;
    const el = map.current?.querySelector<HTMLElement>(`[data-stop="${current}"]`);
    if (!el) return;
    if (el.getBoundingClientRect().bottom > window.innerHeight - 90) el.scrollIntoView({ block: "center", behavior: "instant" });
    const seen = new IntersectionObserver(([e]) => setAway(e!.isIntersecting ? null : e!.boundingClientRect.top < 0 ? "up" : "down"), { rootMargin: "-60px 0px -80px" });
    seen.observe(el);
    return () => seen.disconnect();
  }, [current]);

  const goUnit = (n: number) => { setList(false); requestAnimationFrame(() => document.getElementById(`unit-${n}`)?.scrollIntoView({ block: "start", behavior: "smooth" })); };
  return (
    <div className={s.map} ref={map}>
      <div className={s.sky}>
        <WattleSprig className={s.sprig} />
        <div className={s.skyText}>
          <h1>Your path</h1>
          {ready ? <p>{done === 0 ? "Twelve units, from hello to your vision." : done === LESSONS.length ? "You walked the whole road. Go back for the missing stars." : `${done} of ${count(LESSONS.length)} stops behind you.`}</p> : <p>Twelve units, from hello to your vision.</p>}
          <Button colour="quiet" size="small" icon="map" onClick={() => setList(true)}>See all units</Button>
        </div>
        <Hills className={s.hills} />
      </div>
      {ready ? UNITS.map((u) => <UnitLand key={u.id} unit={u} lessons={lessons} currentId={current} onPick={setPicked} />) : <div className={s.wait} aria-busy="true"><Skeleton h={130} /><Skeleton h={620} /></div>}
      {ready && <div className={s.end}><Animal name="kookaburra" mood={done === LESSONS.length ? "wow" : "calm"} size={96} /><p><strong>{done === LESSONS.length ? "This is the end of the road." : "The road ends here."}</strong><br />{done === LESSONS.length ? "Your English will keep growing in the arcade and on real calls." : "When you get here, you can introduce, explain, price, close and share a vision."}</p></div>}
      {away && current && <button type="button" className={s.back} onClick={() => stop(current)?.scrollIntoView({ block: "center", behavior: "smooth" })}><Icon name="down" size={22} style={{ transform: away === "up" ? "rotate(180deg)" : undefined }} />My next stop</button>}
      <StopSheet id={picked} lessons={lessons} onClose={() => setPicked(null)} onPick={setPicked} />
      <Sheet open={list} onClose={() => setList(false)} label="All units">
        <div className="stack">
          <div className="between"><h2>All units</h2><IconButton name="x" label="Close" onClick={() => setList(false)} /></div>
          <p className="muted">The first stop of every unit is open, so you can start where you need it most.</p>
          <ul className={s.units}>{UNITS.map((u) => { const n = u.lessons.filter((l) => l.id in lessons).length; return <li key={u.id}><button type="button" onClick={() => goUnit(u.n)}><Animal name={coachAnimal(u.coach)} size={44} /><span className="grow"><strong>{u.n}. {u.title}</strong><Bar value={n} max={8} colour={u.colour} label={`${n} of 8 stops done`} /></span><span className="small muted num">{n} of 8</span></button></li>; })}</ul>
        </div>
      </Sheet>
    </div>
  );
}
