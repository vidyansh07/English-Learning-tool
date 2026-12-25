"use client";
/** For email and WhatsApp tasks: writing comes first, and it looks like the real thing. */
import { useRef, useState } from "react";
import { Button, Icon } from "@/components/ui";
import type { Spoken } from "@/components/talk/TalkBox";
import { mentions, tokens, wordCount } from "@/engine/text";
import s from "./write.module.css";

export function WriteBox({ kind, to, targets, onDone, draft = "" }: { kind: "email" | "whatsapp"; to: string; /** Power words to tick while writing. */ targets: string[]; onDone: (s: Spoken) => void; draft?: string }) {
  const [text, setText] = useState(draft), since = useRef(0), toks = tokens(text), n = wordCount(text);
  return (
    <form className={s.box} onSubmit={(e) => { e.preventDefault(); if (text.trim()) onDone({ text: text.trim(), seconds: Math.max(5, (Date.now() - (since.current || Date.now())) / 1000), typed: true }); }}>
      <div className={`${s.window} ${kind === "whatsapp" ? s.chat : ""}`}>
        <div className={s.bar}><Icon name={kind === "email" ? "paper" : "chat"} /><span>{kind === "email" ? "Email to" : "Message to"} <strong>{to}</strong></span></div>
        <label className="sr" htmlFor="write-box">{kind === "email" ? "Your email" : "Your message"}</label>
        <textarea id="write-box" className={s.paper} rows={kind === "email" ? 10 : 6} placeholder={kind === "email" ? `Hi ${to},` : `Hi ${to}, …`} value={text} onChange={(e) => { since.current ||= Date.now(); setText(e.target.value); }} />
      </div>
      {targets.length > 0 && <ul className={s.words} aria-label="Power words">{targets.map((t) => { const on = mentions(toks, t); return <li key={t} data-hit={on}>{on && <Icon name="check" size={16} />}{t}{on && <span className="sr"> (used)</span>}</li>; })}</ul>}
      <div className={s.foot}><Button type="submit" size="big" wide disabled={!text.trim()}>Check it</Button><span className="muted small num">{n ? `${n} ${n === 1 ? "word" : "words"}` : "Write it the way you would send it."}</span></div>
    </form>
  );
}
