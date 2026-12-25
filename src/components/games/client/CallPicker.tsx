"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Animal } from "@/components/art/Animal";
import { Button, ChipButton, Empty, Icon, Segmented, Stars } from "@/components/ui";
import { STAGES, type Scenario, type Stage } from "@/content/schema";
import { EFFORT, isWon, nextScenario, stageName, starsFor, WIN_TRUST, type Best } from "./logic";
import type { Practice } from "./usePractice";
import s from "./client.module.css";

type Effort = "all" | "easy" | "medium" | "hard";
const fits = (level: number, e: Effort) => e === "all" || (e === "easy" ? level <= 2 : e === "medium" ? level === 3 : level >= 4);

/** One client is ringing. The rest wait in a list you can filter. */
export function CallPicker({ practice, best, level, stage: start, onPick }: { practice: Practice; best: Map<string, Best>; level: number; stage?: string; onPick: (sc: Scenario) => void }) {
  const { scenarios, personaOf } = practice;
  const stages = useMemo(() => STAGES.filter((x) => scenarios.some((sc) => sc.stage === x)), [scenarios]);
  const [stage, setStage] = useState<Stage | "all">(stages.includes(start as Stage) ? (start as Stage) : "all");
  const [effort, setEffort] = useState<Effort>("all"), [all, setAll] = useState(false);
  // On a phone the chips scroll. Show the chosen one when a link opened this page with a stage.
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = strip.current, on = el?.querySelector<HTMLElement>('[aria-pressed="true"]'); if (el && on) el.scrollLeft = on.offsetLeft - el.offsetLeft - 60; }, []);
  const inStage = scenarios.filter((x) => stage === "all" || x.stage === stage);
  const next = nextScenario(inStage, best, level);
  const list = inStage.filter((x) => fits(x.level, effort)).sort((a, b) => Number(isWon(best.get(a.id))) - Number(isWon(best.get(b.id))) || a.level - b.level);
  const shown = all ? list : list.slice(0, 8);
  const won = scenarios.filter((x) => isWon(best.get(x.id))).length;
  const caller = next && personaOf(next);
  return (
    <div className="stack-l">
      {next && caller && (
        <section className={s.ringing} aria-label="Suggested call">
          <span className={s.ring}><Animal name={caller.animal} mood="happy" size={132} title={caller.name} /></span>
          <div className="stack-s">
            <p className={s.calling}>{caller.name} is calling</p>
            <h2>{next.title}</h2>
            <p>{caller.role}, {caller.business}</p>
            <div className={s.answer}><Button size="big" colour="gum" icon="chat" onClick={() => onPick(next)}>Take the call</Button></div>
          </div>
        </section>
      )}
      <section className="stack">
        <div className="between"><h2>All calls</h2><span className="muted num">{won} of {scenarios.length} won</span></div>
        <div ref={strip} className={s.strip} role="group" aria-label="Part of the talk">
          <ChipButton on={stage === "all"} onClick={() => setStage("all")}>All</ChipButton>
          {stages.map((x) => <ChipButton key={x} on={stage === x} onClick={() => setStage(x)}>{stageName(x)}</ChipButton>)}
        </div>
        <Segmented label="Difficulty" value={effort} onChange={setEffort} options={[{ value: "all", label: "Any level" }, { value: "easy", label: "Easy" }, { value: "medium", label: "Medium" }, { value: "hard", label: "Hard" }]} />
        {list.length ? <ul className={s.calls}>{shown.map((sc) => {
          const p = personaOf(sc), b = best.get(sc.id);
          return <li key={sc.id}><button type="button" className={s.call} onClick={() => onPick(sc)}>
            <Animal name={p.animal} mood={isWon(b) ? "happy" : "calm"} size={54} />
            <span className={`grow ${s.callText}`}><strong>{sc.title}</strong><span className="muted small">{p.name}. {EFFORT[sc.level]}.</span></span>
            {b ? <span className={s.done}><Stars n={starsFor(b.trust)} size={16} /><span className="muted small num">Trust {b.trust}</span></span> : <Icon name="chevron" />}
          </button></li>;
        })}</ul> : <Empty title="No calls at this level here" action={<Button colour="quiet" onClick={() => setEffort("all")}>Show any level</Button>}>Try another level or another part of the talk.</Empty>}
        {shown.length < list.length && <Button colour="quiet" onClick={() => setAll(true)}>Show all {list.length} calls</Button>}
        <p className="muted small">You win a client when trust reaches {WIN_TRUST}. All clients are invented for practice.</p>
      </section>
    </div>
  );
}
