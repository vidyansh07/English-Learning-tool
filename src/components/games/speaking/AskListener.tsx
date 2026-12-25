"use client";
import { useEffect, useRef, useState } from "react";
import { Animal, type AnimalName } from "@/components/art/Animal";
import { Bar, Bubble, Button, Chip, Notice } from "@/components/ui";
import { AiProblem, askAi, useAi } from "@/lib/ai";
import type { TaskAnswer } from "@/lib/ai-types";

/** An AI listener says what it understood. Renders nothing when AI is not connected. */
export function AskListener({ topic, listener, text, animal = "koala", label = "Ask a listener" }: { topic: string; listener: string; text: string; animal?: AnimalName; label?: string }) {
  const ai = useAi(), stop = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [out, setOut] = useState<TaskAnswer<"explain"> | null>(null);
  useEffect(() => () => stop.current?.abort(), []);
  if (!ai.ready) return null;
  const ask = async () => {
    stop.current = new AbortController();
    setBusy(true); setError("");
    try { setOut(await askAi("explain", { topic: topic.slice(0, 200), listener: listener.slice(0, 200), text: text.slice(0, 3000) }, stop.current.signal)); }
    catch (e) { if ((e as Error).name === "AbortError") return; setError(e instanceof AiProblem ? e.message : "The listener did not answer. Try again."); }
    setBusy(false);
  };
  if (!out) return <div className="stack-s"><div><Button colour="jacaranda" size="small" icon="sparkle" disabled={busy} onClick={() => void ask()}>{busy ? "Listening to you…" : label}</Button></div>{error && <Notice colour="bottlebrush">{error}</Notice>}</div>;
  const understood = Math.round(out.score <= 1 ? out.score * 100 : out.score);
  return (
    <div className="row" style={{ alignItems: "flex-start", gap: 18 }} aria-live="polite">
      <Animal name={animal} mood={understood >= 70 ? "happy" : "thinking"} size={64} />
      <Bubble className="grow stack-s">
        <p><strong>What I understood:</strong> {out.heard}</p>
        <Bar value={understood} max={100} colour={understood >= 70 ? "gum" : "wattle"} label={`Understood ${understood} out of 100`} />
        {out.confusing.length > 0 && <div className="row-wrap"><span className="muted small">Lost me:</span>{out.confusing.slice(0, 4).map((c) => <Chip key={c} colour="bottlebrush">{c}</Chip>)}</div>}
        <p><strong>Clearer:</strong> {out.better}</p>
        <p className="muted">{out.tip}</p>
      </Bubble>
    </div>
  );
}
