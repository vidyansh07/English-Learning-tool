"use client";
/** Small pieces the quick games share: option cards on the start screen, word rows on the end screen, load states. */
import type { ReactNode } from "react";
import { Button, Empty, Hindi, Icon, SaveButton, SayButton, Skeleton } from "@/components/ui";
import s from "./parts.module.css";

export interface Choice<T extends string> { value: T; title: string; line: ReactNode; disabled?: boolean }
/** One choice from a short list, with an example instead of a description. */
export function Choices<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: Choice<T>[]; onChange: (v: T) => void }) {
  return (
    <fieldset className={s.choices}>
      <legend>{label}</legend>
      {options.map((o) => (
        <label key={o.value} className={s.choice} data-off={o.disabled || undefined}>
          <input type="radio" name={label} value={o.value} checked={value === o.value} disabled={o.disabled} onChange={() => onChange(o.value)} />
          <strong>{o.title}</strong><span className={s.line}>{o.line}</span>
          <span className={s.tick}><Icon name="check" size={16} /></span>
        </label>
      ))}
    </fieldset>
  );
}

/** One learned item on an end screen: hear it, read it, keep it. */
export function WordRow({ word, also, meaning, hindi, saveId, bad, say = word }: { word: string; also?: string; /** What the voice reads, when it is not the word itself. */ say?: string; meaning: ReactNode; hindi?: string; saveId?: string; /** Marks something missed. */ bad?: boolean }) {
  return (
    <li className={s.wordRow}>
      {bad !== undefined && <span className={bad ? s.bad : s.good}><Icon name={bad ? "x" : "check"} size={18} /><span className="sr">{bad ? "Missed" : "Right"}</span></span>}
      <div className="grow"><p className={s.word}>{word}{also && <span className={s.also}> {also}</span>}</p><p className="muted small">{meaning}{hindi && <> <Hindi>{hindi}</Hindi></>}</p></div>
      <SayButton text={say} />
      {saveId && <SaveButton id={saveId} what={word} />}
    </li>
  );
}
export function WordList({ title, children }: { title: string; children: ReactNode }) {
  return <section className={s.list}><h3>{title}</h3><ul>{children}</ul></section>;
}

export function PackWait({ error, retry, h = 320 }: { error: boolean; retry: () => void; h?: number }) {
  return error ? <Empty title="The words did not load" action={<Button icon="refresh" onClick={retry}>Try again</Button>}>Check your internet connection, then try again.</Empty> : <Skeleton h={h} />;
}
