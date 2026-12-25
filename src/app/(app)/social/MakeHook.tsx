"use client";
import { useEffect, useMemo, useState } from "react";
import { Button, Field, IconButton, SayButton, Sheet } from "@/components/ui";
import { tint } from "@/components/accent/sounds";
import type { Hook, TrendWord } from "@/content/schema";
import { mentions, wordCount } from "@/engine/text";
import { useStore } from "@/store/store";
import { CopyButton } from "./CopyButton";
import { HOOK_TYPE } from "./HookLibrary";
import { fillPattern, patternParts } from "./checks";
import s from "./social.module.css";

/** Fill the pattern with your own facts. The draft is kept with your scripts, so it syncs and waits for you. */
export function MakeHook({ hook, trends, onClose }: { hook: Hook | null; trends: TrendWord[]; onClose: () => void }) {
  return <Sheet open={Boolean(hook)} onClose={onClose} label="Make my own hook">{hook && <Form key={hook.id} hook={hook} trends={trends} onClose={onClose} />}</Sheet>;
}
function Form({ hook, trends, onClose }: { hook: Hook; trends: TrendWord[]; onClose: () => void }) {
  const save = useStore((st) => st.saveScript), kept = useStore((st) => st.scripts[hook.id]?.text);
  const parts = useMemo(() => patternParts(hook.pattern), [hook.pattern]), blanks = parts.filter((p) => "blank" in p);
  const [values, setValues] = useState<string[]>(() => { try { const v: unknown = JSON.parse(kept ?? "null"); return Array.isArray(v) ? v.map(String) : []; } catch { return []; } });
  const text = fillPattern(parts, values), ready = blanks.every((b) => values[b.n]?.trim()), words = wordCount(text);
  const tired = trends.filter((t) => t.tiredness >= 2 && mentions(values.join(" . "), t.word))[0];
  useEffect(() => { if (!values.some((v) => v?.trim())) return; const t = setTimeout(() => { const body = JSON.stringify(values); if (useStore.getState().scripts[hook.id]?.text !== body) save(hook.id, body); }, 700); return () => clearTimeout(t); }, [values, hook.id, save]);
  return (
    <div className="stack" style={tint(HOOK_TYPE[hook.type].colour)}>
      <div className="between"><h2>Make my own hook</h2><IconButton name="x" label="Close" onClick={onClose} /></div>
      <div className={s.preview} aria-live="polite">{parts.map((p, i) => ("text" in p ? <span key={i}>{p.text}</span> : values[p.n]?.trim() ? <strong key={i}>{values[p.n]!.trim()}</strong> : <span key={i} className={s.blank}>{p.blank}</span>))}</div>
      <p className="muted">Example: {hook.strong}</p>
      {blanks.map((b) => <Field key={b.n} label={b.blank.charAt(0).toUpperCase() + b.blank.slice(1)} value={values[b.n] ?? ""} maxLength={70} onChange={(e) => setValues((v) => { const c = [...v]; for (let i = 0; i <= b.n; i++) c[i] ??= ""; c[b.n] = e.target.value; return c; })} />)}
      {ready && <p className={s.verdict} role="status">{tired ? `“${tired.word}” is tired. Try “${tired.fresher[0]}”.` : words > 16 ? `${words} words. Try to say it in 14 or fewer.` : `${words} words. Read it aloud once. If you run out of breath, cut it.`}</p>}
      <div className="row-wrap"><CopyButton text={text} disabled={!ready} label="Copy my hook" />{ready && <SayButton text={text} label="Hear my hook" slow />}</div>
      <p className="muted small">Only write numbers and stories that are true. Your draft is kept here for next time.</p>
    </div>
  );
}
