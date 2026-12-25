"use client";
import { useId, useState } from "react";
import { Button, Icon, IconButton, SayButton, Segmented } from "@/components/ui";
import type { Rewrite } from "@/content/schema";
import { CopyButton } from "./CopyButton";
import { CHANNEL_NAME, type Channel } from "./checks";
import s from "./social.module.css";

const CHANNELS = Object.keys(CHANNEL_NAME) as Channel[];
/** One rough message, written properly for four places. */
export function Rewrites({ list, onMine }: { list: Rewrite[]; onMine: () => void }) {
  const [at, setAt] = useState(0), [channel, setChannel] = useState<Channel>("instagram"), id = useId();
  const r = list[at];
  if (!r) return null;
  const text = r.versions[channel];
  return (
    <section className="stack" aria-label="One message, four channels">
      <div className={s.chooser}>
        <IconButton name="back" label="Previous message" disabled={at === 0} onClick={() => setAt(at - 1)} />
        <div className="grow"><label htmlFor={id} className="sr">Message</label><select id={id} className={s.select} value={at} onChange={(e) => setAt(Number(e.target.value))}>{list.map((x, i) => <option key={x.id} value={i}>{x.title}</option>)}</select></div>
        <IconButton name="arrow" label="Next message" disabled={at === list.length - 1} onClick={() => setAt(at + 1)} />
      </div>
      <div className={s.compare}>
        <div className={s.rough}><h3>The rough message</h3><p>{r.rough}</p></div>
        <div className="stack">
          <div className={s.tight}><Segmented<Channel> label="Channel" value={channel} onChange={setChannel} options={CHANNELS.map((c) => ({ value: c, label: CHANNEL_NAME[c] }))} /></div>
          <div aria-live="polite"><Message channel={channel} text={text} /></div>
          <div className="row-wrap"><CopyButton text={text} size="small" /><SayButton text={text.replace(/^Subject:[^\n]*\n+/, "")} label="Hear it" slow /></div>
        </div>
      </div>
      <div className={s.notice}><h3>What to notice</h3><ul>{r.notice.map((n) => <li key={n}><Icon name="bulb" size={20} /><span>{n}</span></li>)}</ul></div>
      <div><Button colour="lagoon" icon="pen" onClick={onMine}>Try it with my own message</Button></div>
    </section>
  );
}
/** Each channel looks like itself, so the tone makes sense. */
function Message({ channel, text }: { channel: Channel; text: string }) {
  if (channel === "email") {
    const [, subject, body] = text.match(/^Subject:\s*([^\n]*)\n+([\s\S]*)$/) ?? [null, "", text];
    return <article className={s.email}>{subject && <header><span className="muted">Subject</span><strong>{subject}</strong></header>}<p>{body}</p></article>;
  }
  if (channel === "whatsapp") return <div className={s.chat}><p>{text}<span className={s.ticks}>9:41 <Icon name="check" size={15} /></span></p></div>;
  if (channel === "pitch") return <blockquote className={s.spoken}><Icon name="mic" size={26} /><p>{text}</p></blockquote>;
  const [first, ...rest] = text.split("\n");
  return <article className={s.insta}><p className={s.firstLine}>{first}</p><p>{rest.join("\n").trim()}</p><footer aria-hidden="true"><Icon name="heart" size={24} /><Icon name="chat" size={24} /><Icon name="arrow" size={24} /></footer></article>;
}
