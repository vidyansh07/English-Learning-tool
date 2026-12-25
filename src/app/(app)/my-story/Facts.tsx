"use client";
/** The learner's own facts in three short steps. Each answer is shown inside a real sentence while you type. */
import { useEffect, useRef, useState } from "react";
import { Button, Icon, Notice } from "@/components/ui";
import { useSay } from "@/components/games/memory/useSay";
import type { Slot } from "@/content/schema";
import { fillSlots, type StoryProfile } from "@/content/slots";
import { useProfile, useSettings, useStore } from "@/store/store";
import { hintsFor, readyFacts, tidy } from "@/engine/facts/checks";
import { FactField } from "./FactField";
import { blockedSlots, missingSlots, segments } from "./fill";
import s from "./my-story.module.css";
import { STEPS, STEP_TALK } from "./plan";

export function Facts({ step, focus, onStep, onScripts }: { step: number; /** Open with the cursor in this answer. */ focus?: Slot; onStep: (n: number) => void; onScripts: () => void }) {
  const saved = useProfile(), setProfile = useStore((x) => x.setProfile), { noAudio } = useSettings(), say = useSay();
  const [draft, setDraft] = useState<StoryProfile>(saved), [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const waiting = useRef<StoryProfile>({}), timer = useRef<ReturnType<typeof setTimeout>>(undefined), title = useRef<HTMLHeadingElement>(null), form = useRef<HTMLFormElement>(null), seen = useRef(step);
  const flush = () => { clearTimeout(timer.current); if (Object.keys(waiting.current).length) { setProfile(waiting.current); waiting.current = {}; setState("saved"); } };
  const latest = useRef(flush); latest.current = flush;
  useEffect(() => () => latest.current(), []);
  const change = (slot: Slot, v: string) => { setDraft((d) => ({ ...d, [slot]: v })); waiting.current[slot] = tidy(v); setState("saving"); clearTimeout(timer.current); timer.current = setTimeout(() => latest.current(), 600); };
  useEffect(() => { if (seen.current !== step) { seen.current = step; title.current?.focus({ preventScroll: true }); } }, [step]);
  useEffect(() => { if (focus) form.current?.querySelector<HTMLElement>(`[data-slot="${focus}"]`)?.focus(); }, [focus]);

  const info = STEPS[step]!, talk = STEP_TALK[step]!;
  const clean = Object.fromEntries(Object.entries(draft).map(([k, v]) => [k, typeof v === "string" ? tidy(v) : v])) as StoryProfile;
  const progress = STEPS.map((x) => ({ filled: x.slots.filter((k) => clean[k]).length, open: x.slots.filter((k) => clean[k] && hintsFor(k, clean[k]!).some((h) => !h.soft)).length }));
  const parts = segments(talk, clean), blocked = blockedSlots(parts), move = (n: number) => { flush(); say.stop(); onStep(n); };
  return (
    <div className={s.facts}>
      <ol className={s.steps}>{STEPS.map((x, i) => { const { filled, open } = progress[i]!, done = filled === x.slots.length && !open; return (
        <li key={x.title}><button type="button" aria-current={i === step ? "step" : undefined} data-full={done || undefined} data-open={open > 0 || undefined} onClick={() => move(i)}><span className={s.stepNum}>{done ? <Icon name="check" size={18} /> : i + 1}</span><span><strong>{x.title}</strong><span className="num">{open ? `${open} to fix` : `${filled} of ${x.slots.length}`}</span></span></button></li>); })}</ol>
      <form className={s.form} ref={form} onSubmit={(e) => e.preventDefault()}>
        <header className="between"><div><h2 ref={title} tabIndex={-1}>{info.title}</h2><p className="muted">{info.line}</p></div><span className={s.saved} role="status">{state === "saved" ? <><Icon name="check" size={18} />Saved</> : state === "saving" ? "Saving…" : ""}</span></header>
        {info.slots.map((slot) => <FactField key={slot} slot={slot} value={draft[slot] ?? ""} onChange={(v) => change(slot, v)} onBlur={flush} />)}
      </form>
      <aside className={s.aside}>
        <div className={s.heard}>
          <h3>What a client hears</h3>
          <p className={s.heardText}>{parts.map((p, i) => p.slot ? <span key={i} className={p.sample ? s.sample : s.mine}>{p.text}</span> : p.text)}</p>
          {parts.some((p) => p.sample) && <p className={s.heardNote}>Words with dots under them are examples. {missingSlots(parts).length > 0 && "Type your own to replace them. "}{blocked.length > 0 && `Fix ${blocked.length === 1 ? "the answer" : `the ${blocked.length} answers`} with a yellow note to hear your own words here.`}</p>}
          {say.failed && <Notice>This device could not play the voice. Read it aloud yourself.</Notice>}
          {!noAudio && <div><Button colour="quiet" size="small" icon={say.at >= 0 ? "stop" : "volume"} onClick={() => (say.at >= 0 ? say.stop() : void say.play([fillSlots(talk, readyFacts(clean))]))}>{say.at >= 0 ? "Stop" : "Listen"}</Button></div>}
        </div>
        <Button size="big" wide onClick={() => { if (step < 2) move(step + 1); else { flush(); onScripts(); } }}>{step < 2 ? `Next: ${STEPS[step + 1]!.title.toLowerCase()}` : "See my scripts"}</Button>
        <p className={s.privacy}><Icon name="lock" size={18} /><span>Your facts stay on this device. If you turn on sync, a copy goes to your own online account. They go to an AI service only when you use an AI feature.</span></p>
      </aside>
    </div>
  );
}
