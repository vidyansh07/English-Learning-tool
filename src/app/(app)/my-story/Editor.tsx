"use client";
/** Edit a script. The offline grammar check points at slips before you save. */
import { useMemo, useState } from "react";
import { Button, Icon, TextArea } from "@/components/ui";
import { applyCorrections, checkGrammar } from "@/engine/grammar-check";
import { secondsFor } from "./fill";
import s from "./my-story.module.css";

export function Editor({ text, onSave, onCancel }: { text: string; onSave: (t: string) => void; onCancel: () => void }) {
  const [draft, setDraft] = useState(text), slips = useMemo(() => checkGrammar(draft), [draft]);
  const words = draft.trim().split(/\s+/).filter(Boolean).length;
  return (
    <div className="stack">
      <TextArea label="Your script" value={draft} onChange={(e) => setDraft(e.target.value)} rows={11} maxLength={2000} autoFocus hint={`${words} words, about ${secondsFor(draft)} seconds. Short sentences are easier to say.`} />
      {slips.length > 0 && <section className={s.slips} aria-label="Possible slips"><h3>Check {slips.length === 1 ? "this" : "these"} before you save</h3><ul>{slips.slice(0, 5).map((c) => <li key={`${c.index}${c.wrong}`}><button type="button" onClick={() => setDraft(applyCorrections(draft, [c]))}><span><s>{c.wrong}</s> <strong>{c.right}</strong></span><Icon name="check" size={20} /><span className="sr">Fix it</span></button><p className="muted small">{c.why}</p></li>)}</ul></section>}
      <Button size="big" wide disabled={words < 5} onClick={() => onSave(draft.trim())}>Save my version</Button>
      <Button colour="plain" onClick={onCancel}>Cancel</Button>
    </div>
  );
}
