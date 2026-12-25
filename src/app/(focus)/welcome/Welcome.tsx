"use client";
/** The first visit: a short talk with Kooka, then an optional test. Each step has its own address, so going back works. */
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bar, IconButton, Skeleton } from "@/components/ui";
import { loadPacks } from "@/content/load";
import type { Exercise } from "@/engine/types";
import { CORE_PACKS } from "@/engine/session";
import { useReady } from "@/store/store";
import { Quiz, TestIntro } from "./Placement";
import { Ready } from "./Result";
import { Hello, Name, Sound, Time, Work } from "./Steps";

const STEPS = ["hello", "name", "work", "time", "sound", "test", "quiz", "ready"] as const;
type Step = (typeof STEPS)[number];

export function Welcome() {
  const ready = useReady(), asked = useSearchParams().get("step") as Step | null;
  const [quiz, setQuiz] = useState<Exercise[] | null>(null), [sound, setSound] = useState(true);
  const depth = useRef(0), box = useRef<HTMLDivElement>(null);
  // A reload in the middle of the test has no questions any more: offer the test again.
  const step: Step = !asked || !STEPS.includes(asked) ? "hello" : asked === "quiz" && !quiz ? "test" : asked;
  const at = STEPS.indexOf(step), href = (s: Step) => (s === "hello" ? "/welcome" : `/welcome?step=${s}`);
  const go = (s: Step) => { depth.current++; window.history.pushState(null, "", href(s)); };
  const back = () => { if (depth.current > 0) { depth.current--; window.history.back(); } else window.history.replaceState(null, "", href(STEPS[at - 1]!)); };
  const next = () => go(STEPS[at + 1]!);

  useEffect(() => { if (at >= 2) void loadPacks(CORE_PACKS).catch(() => {}); }, [at]); // so the test opens at once
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } window.scrollTo({ top: 0 }); box.current?.focus({ preventScroll: true }); }, [step]);

  if (!ready) return <div className="stack"><Skeleton h={48} /><Skeleton h={420} /></div>;
  if (step === "quiz" && quiz) return <Quiz exercises={quiz} />;
  if (step === "ready") return <Ready placed={null} />;
  return (
    <>
      <div className="row" style={{ minHeight: 48, marginBottom: 8 }}>
        {at > 0 ? <IconButton name="back" label="Go back" onClick={back} /> : <span style={{ width: 44 }} />}
        <div className="grow"><Bar value={at + 1} max={6} label={`Step ${at + 1} of 6`} colour="wattle" /></div>
        <span style={{ width: 44 }} />
      </div>
      <div ref={box} tabIndex={-1} key={step} style={{ flex: 1, display: "flex", flexDirection: "column", outline: "none", animation: "rise 0.3s" }}>
        {step === "hello" && <Hello onNext={next} />}
        {step === "name" && <Name onNext={next} />}
        {step === "work" && <Work onNext={next} />}
        {step === "time" && <Time onNext={next} />}
        {step === "sound" && <Sound onNext={next} heard={setSound} />}
        {step === "test" && <TestIntro sound={sound} onStart={(x) => { setQuiz(x); go("quiz"); }} onSkip={() => go("ready")} />}
      </div>
    </>
  );
}
