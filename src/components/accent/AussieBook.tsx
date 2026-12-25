"use client";
import { useState } from "react";
import { Button, ChipButton, Empty, Field, Icon, SaveButton, SayButton, Toggle } from "@/components/ui";
import type { AussiePhrase } from "@/content/schema";
import { tint } from "./sounds";
import s from "./aussie-book.module.css";

type Entry = Pick<AussiePhrase, "id" | "phrase" | "meaning" | "example" | "use">;
const USE = {
  "client-safe": { label: "Safe with clients", short: "Safe", icon: "shield", colour: "gum" },
  "casual-only": { label: "Casual chats only", short: "Casual", icon: "chat", colour: "wattle" },
  "understand-only": { label: "Understand, don't say", short: "Only understand", icon: "headphones", colour: "reef" },
} as const;
type Use = keyof typeof USE;

export function AussieBook({ phrases }: { phrases: Entry[] }) {
  const [use, setUse] = useState<Use | "">(""), [find, setFind] = useState(""), [guess, setGuess] = useState(false), [seen, setSeen] = useState<Set<string>>(new Set());
  const q = find.trim().toLowerCase();
  const shown = phrases.filter((p) => (!use || p.use === use) && (!q || `${p.phrase} ${p.meaning}`.toLowerCase().includes(q)));
  return (
    <div className="stack">
      <Field label="Find a phrase or a meaning" type="search" placeholder="arvo, busy, on time…" value={find} onChange={(e) => setFind(e.target.value)} />
      <div className="row-wrap" role="group" aria-label="Where you can use it">
        <ChipButton on={!use} onClick={() => setUse("")}>All {phrases.length}</ChipButton>
        {(Object.keys(USE) as Use[]).map((k) => <ChipButton key={k} on={use === k} onClick={() => setUse(use === k ? "" : k)}><Icon name={USE[k].icon} size={18} />{USE[k].short}</ChipButton>)}
      </div>
      <Toggle label="Hide the meanings" hint="Guess first, then tap to check. Guessing helps you remember." on={guess} onChange={(v) => { setGuess(v); setSeen(new Set()); }} />
      <p className="sr" role="status">{shown.length} phrases</p>
      {shown.length === 0 && <Empty title="No phrase like that yet" action={<Button colour="quiet" onClick={() => { setFind(""); setUse(""); }}>Show all phrases</Button>}>Try one word from it, or a word from its meaning.</Empty>}
      <ul className={s.list}>
        {shown.map((p) => {
          const u = USE[p.use], hidden = guess && !seen.has(p.id);
          return (
            <li key={p.id} id={p.id} className={s.item} style={tint(u.colour)}>
              <div className={s.top}><h2 className={s.phrase}>{p.phrase}</h2><span className={s.acts}><SayButton text={p.phrase} /><SaveButton id={p.id} what={p.phrase} /></span></div>
              {hidden
                ? <button type="button" className={s.cover} onClick={() => setSeen((x) => new Set(x).add(p.id))}>Show the meaning</button>
                : <><p className={s.meaning}>{p.meaning.charAt(0).toUpperCase() + p.meaning.slice(1).replace(/\.$/, "")}.</p>
                  <div className={s.example}><p>“{p.example}”</p><SayButton text={p.example} label="Hear the example" /></div></>}
              <span className={s.use}><Icon name={u.icon} size={17} />{u.label}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
