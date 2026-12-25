"use client";
import { useState } from "react";
import { Button, Empty, Field, Icon, SaveButton, SayButton, Segmented } from "@/components/ui";
import { tint } from "@/components/accent/sounds";
import type { TrendWord } from "@/content/schema";
import s from "./social.module.css";

const TIRED = { 1: { label: "Still fresh", colour: "gum" }, 2: { label: "Getting tired", colour: "wattle" }, 3: { label: "Worn out", colour: "bottlebrush" } } as const;
type Level = keyof typeof TIRED;
const PLACE = { instagram: "Instagram", linkedin: "LinkedIn", youtube: "YouTube", everywhere: "Everywhere" } as const;

/** Internet words with a battery: how much life is left in them, and what to say instead. */
export function TrendWords({ words }: { words: TrendWord[] }) {
  const [level, setLevel] = useState<"all" | "1" | "2" | "3">("all"), [find, setFind] = useState(""), [open, setOpen] = useState("");
  const q = find.trim().toLowerCase();
  const shown = words.filter((w) => (level === "all" || w.tiredness === Number(level)) && (!q || `${w.word} ${w.meaning} ${w.fresher.join(" ")}`.toLowerCase().includes(q))).sort((a, b) => a.word.localeCompare(b.word));
  return (
    <section id="words" className="stack" aria-label="Internet words">
      <Segmented label="How tired the word is" value={level} onChange={setLevel} options={[{ value: "all", label: `All ${words.length}` }, { value: "3", label: "Worn out" }, { value: "2", label: "Tired" }, { value: "1", label: "Fresh" }]} />
      <Field label="Find a word" type="search" placeholder="unlock, journey, POV…" value={find} onChange={(e) => setFind(e.target.value)} />
      <p className="sr" role="status">{shown.length} words</p>
      {shown.length === 0 && <Empty title={`“${find.trim()}” is not on the list`} action={<Button colour="quiet" onClick={() => { setFind(""); setLevel("all"); }}>Show all words</Button>}>That can be good news: it may still be fresh.</Empty>}
      <ul className={s.words}>
        {shown.map((w) => {
          const t = TIRED[w.tiredness as Level], on = open === w.id;
          return (
            <li key={w.id} className={s.word} style={tint(t.colour)}>
              <div className={s.wordTop}><div><h3>{w.word}</h3><p className="muted">{w.meaning}</p></div><span className={s.life}><Battery left={4 - w.tiredness} /><span>{t.label}</span></span></div>
              <div className={s.fresher}><span className="muted small">{w.tiredness === 1 ? "Also try" : "Say instead"}</span>{w.fresher.map((f) => <span key={f} className={s.fresh}>{f}</span>)}</div>
              <div className="between"><button type="button" className={s.more} aria-expanded={on} onClick={() => setOpen(on ? "" : w.id)}>{on ? "Hide the example" : "See it in a post"}<Icon name="down" size={18} style={{ transform: on ? "rotate(180deg)" : undefined }} /></button><SaveButton id={w.id} what={w.word} /></div>
              {on && <div className={s.beforeAfter}><p><span className={s.tag}>Tired</span>{w.tiredExample}</p><p className={s.good}><span className={s.tag}>Fresher</span>{w.fresherExample}<SayButton text={w.fresherExample} label="Hear the fresher line" /></p><p className="muted small">Seen most on: {PLACE[w.platform]}</p></div>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
function Battery({ left }: { left: number }) {
  return <svg viewBox="0 0 46 24" width="46" height="24" aria-hidden="true" className={s.battery}><rect x="1.5" y="1.5" width="38" height="21" rx="6" /><path d="M43 8.500v7" />{[0, 1, 2].map((i) => <rect key={i} x={6 + i * 11} y="6" width="8" height="12" rx="2.5" className={i < left ? s.charge : s.empty} />)}</svg>;
}
