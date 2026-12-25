"use client";
/** Optional: the AI writes a new version from the learner's facts. Nothing is sent before the button is pressed. */
import { useEffect, useRef, useState } from "react";
import { Button, Chip, Field, LinkButton, Notice } from "@/components/ui";
import { SLOTS, type Blueprint } from "@/content/schema";
import { SLOT_INFO } from "@/content/slots";
import { AiProblem, askAi, useAi } from "@/lib/ai";
import type { TaskAnswer } from "@/lib/ai-types";
import { useProfile } from "@/store/store";
import { readyFacts } from "@/engine/facts/checks";
import s from "./my-story.module.css";

export function AiWriter({ blueprint: b, onUse }: { blueprint: Blueprint; onUse: (text: string) => void }) {
  const ai = useAi(), profile = useProfile();
  const [wish, setWish] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState(""), [out, setOut] = useState<TaskAnswer<"script"> | null>(null);
  const call = useRef<AbortController>(null);
  useEffect(() => () => call.current?.abort(), []);
  const facts = Object.fromEntries(SLOTS.flatMap((k) => { const v = readyFacts(profile)[k] ?? profile[k]?.trim(); return v ? [[SLOT_INFO[k].label, v.slice(0, 300)]] : []; })), count = Object.keys(facts).length;
  if (!ai.ready) return ai.checking ? null : <p className="muted small">Want a script written only for you? <LinkButton href="/settings#ai" colour="plain" size="small">Connect the free AI coach</LinkButton></p>;
  const write = async () => {
    setBusy(true); setError(""); call.current = new AbortController();
    try { setOut(await askAi("script", { goal: b.goal, steps: b.steps.map((x) => x.label), seconds: b.seconds, facts, wish: wish.trim().slice(0, 500) }, call.current.signal)); }
    catch (e) { if ((e as Error).name === "AbortError") return; setError(e instanceof AiProblem ? e.message : "The AI did not answer. Try again."); }
    setBusy(false);
  };
  return (
    <section className={s.ai}>
      <h3>Write it with AI</h3>
      {out ? <>
        <p className={s.script}>{out.script}</p>
        <div className="row-wrap">{out.powerWords.slice(0, 6).map((w) => <Chip key={w} colour="jacaranda">{w}</Chip>)}</div>
        <Notice icon="bulb">{out.tip}</Notice>
        <p className="muted small">{out.script.includes("[") ? "Fill in every [blank] after you save it. " : ""}AI can be wrong, so check every name, number and price.</p>
        <div className="row-wrap"><Button colour="jacaranda" icon="check" onClick={() => onUse(out.script)}>Use this script</Button><Button colour="quiet" icon="refresh" disabled={busy} onClick={() => void write()}>{busy ? "Writing…" : "Write another"}</Button><Button colour="plain" onClick={() => setOut(null)}>Keep mine</Button></div>
      </> : <>
        <Field label="Any wish? (optional)" value={wish} maxLength={300} onChange={(e) => setWish(e.target.value)} placeholder="Warmer, and mention our free trial" />
        <div><Button colour="jacaranda" icon="sparkle" disabled={busy || count < 3} onClick={() => void write()}>{busy ? "Writing your script…" : "Write it with AI"}</Button></div>
        <p className="muted small">{count < 3 ? "Fill in at least three of your facts first." : `This sends your ${count} facts and your wish to the AI service. Nothing is sent before you tap.`}</p>
      </>}
      {error && <Notice colour="bottlebrush">{error}</Notice>}
      <span className="sr" role="status">{out ? "The new script is ready." : ""}</span>
    </section>
  );
}
