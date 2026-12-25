"use client";
/** One answer: the box, the same words inside a real sentence, and a hint when they do not fit. */
import { useEffect, useRef, useState } from "react";
import { Field, Icon, TextArea } from "@/components/ui";
import type { Slot } from "@/content/schema";
import { SLOT_INFO } from "@/content/slots";
import { FRAMES, hintsFor, tailFor, tidy } from "@/engine/facts/checks";
import s from "./my-story.module.css";

const LONG: Slot[] = ["service", "audience", "problem", "project", "solution", "result", "stack", "vision"], NAMES: Slot[] = ["name", "business", "city", "client"];

export function FactField({ slot, value, onChange, onBlur }: { slot: Slot; value: string; onChange: (v: string) => void; onBlur: () => void }) {
  const info = SLOT_INFO[slot], frame = FRAMES[slot], v = tidy(value), found = hintsFor(slot, value)[0];
  // Half a word always looks wrong, so a new hint waits until the typing stops.
  const [settled, setSettled] = useState(value), shown = useRef("");
  useEffect(() => { const t = setTimeout(() => setSettled(value), 700); return () => clearTimeout(t); }, [value]);
  const hint = found && (settled === value || shown.current === found.text) ? found : undefined;
  useEffect(() => { shown.current = hint?.text ?? ""; });
  const box = { label: info.label, value, placeholder: info.sample, maxLength: 160, "data-slot": slot, onBlur: () => { setSettled(value); onBlur(); }, autoCapitalize: NAMES.includes(slot) ? "words" : "none", onChange: (e: { target: { value: string } }) => onChange(e.target.value) };
  return (
    <div className={s.fact} data-state={!v ? undefined : !found || found.soft ? "good" : hint ? "check" : undefined}>
      {LONG.includes(slot) ? <TextArea {...box} rows={2} style={{ minHeight: 78, resize: "none" }} onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} /> : <Field {...box} enterKeyHint="next" />}
      <p className={s.preview}><Icon name={v ? "chat" : "pen"} size={18} /><span><span className="sr">In a sentence: </span>{v ? <>{frame.lead}<strong>{v}</strong>{tailFor(slot, value)}</> : info.ask}</span></p>
      <div aria-live="polite">{hint && <div className={s.hint} data-soft={hint.soft || undefined}><span>{hint.text}</span>{hint.fix && <button type="button" onClick={() => { setSettled(hint.fix!); onChange(hint.fix!); }}>Use "{hint.fix}"</button>}</div>}</div>
    </div>
  );
}
