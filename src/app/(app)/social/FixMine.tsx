"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button, Icon, Notice, SayButton, Segmented, TextArea } from "@/components/ui";
import type { TrendWord } from "@/content/schema";
import { AiProblem, askAi, useAi } from "@/lib/ai";
import type { TaskAnswer, TaskAsk } from "@/lib/ai-types";
import { CopyButton } from "./CopyButton";
import { CHANNEL_NAME, checkMessage, type Channel, type Report } from "./checks";
import s from "./social.module.css";

type Extra = Exclude<TaskAsk<"rewrite">["target"], Channel>;
const EXTRA: Record<Extra, string> = { simple: "Simpler", warmer: "Warmer", shorter: "Shorter" };

/** The learner's own message: free checks for everybody, two full rewrites when AI is connected. */
export function FixMine({ trends }: { trends: TrendWord[] }) {
  const ai = useAi(), [text, setText] = useState(""), [channel, setChannel] = useState<Channel>("instagram"), [report, setReport] = useState<Report | null>(null);
  const [busy, setBusy] = useState<string | null>(null), [answer, setAnswer] = useState<TaskAnswer<"rewrite"> | null>(null), [error, setError] = useState("");
  const call = useRef<AbortController | null>(null), out = useRef<HTMLDivElement>(null);
  useEffect(() => () => call.current?.abort(), []);
  const enough = text.trim().split(/\s+/).filter(Boolean).length >= 4;
  const check = () => { setReport(checkMessage(text, channel, trends)); setTimeout(() => out.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 40); };
  const rewrite = async (target: Channel | Extra) => {
    call.current?.abort();
    const c = (call.current = new AbortController());
    setBusy(target); setError("");
    try { const a = await askAi("rewrite", { text: text.trim().slice(0, 3000), target }, c.signal); if (!c.signal.aborted) setAnswer(a); }
    catch (e) { if (!c.signal.aborted) setError(e instanceof AiProblem ? e.message : "The AI did not answer. Try again."); }
    if (!c.signal.aborted) setBusy(null);
  };
  const open = report?.checks.filter((c) => !c.ok).length ?? 0;
  return (
    <section className="stack" aria-label="Rewrite my message">
      <div className={s.tight}><Segmented<Channel> label="Where will you use it?" value={channel} onChange={(c) => { setChannel(c); if (report) setReport(checkMessage(text, c, trends)); }} options={(Object.keys(CHANNEL_NAME) as Channel[]).map((c) => ({ value: c, label: CHANNEL_NAME[c] }))} /></div>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); if (enough) check(); }}>
        <TextArea label="Your message" rows={6} maxLength={3000} value={text} onChange={(e) => { setText(e.target.value); setReport(null); }} placeholder={channel === "whatsapp" ? "Hi Priya, just checking on…" : channel === "email" ? "Hi Priya,\n\nThank you for your time today…" : "Write it roughly. Mistakes are fine here."} />
        <div className="row-wrap"><Button type="submit" icon="check" disabled={!enough}>Check my message</Button>{ai.ready && <Button colour="jacaranda" icon="sparkle" disabled={!enough || busy !== null} onClick={() => void rewrite(channel)}>{busy === channel ? "Writing two versions" : "Rewrite it with AI"}</Button>}</div>
      </form>
      <div ref={out} aria-live="polite" className="stack">
        {report && <div className={s.report}><h3>{open === 0 ? "Ready to send" : open === 1 ? "One thing to change" : `${open} things to change`}</h3><ul>{report.checks.map((c) => <li key={c.id} className={c.ok ? s.pass : s.todo}><span className={s.mark}><Icon name={c.ok ? "check" : "pen"} size={18} /></span><div><strong>{c.title}</strong><p>{c.detail}</p>{c.swaps && <dl className={s.swaps}>{c.swaps.map((x) => <div key={x.from}><dt>{x.from}</dt><dd>{x.to}</dd></div>)}</dl>}</div></li>)}</ul></div>}
        {error && <Notice colour="bottlebrush">{error}</Notice>}
        {answer && <div className="stack"><h3>Two ways to say it</h3><div className={s.versions}>{answer.versions.slice(0, 2).map((v, i) => <article key={i} className={s.version}><p className={s.body}>{v.text}</p><p className="muted">{v.note}</p><div className="row-wrap"><CopyButton text={v.text} size="small" /><SayButton text={v.text} label="Hear it" slow /></div></article>)}</div>
          {answer.notice.length > 0 && <div className={s.notice}><h3>What to notice</h3><ul>{answer.notice.slice(0, 3).map((n, i) => <li key={i}><Icon name="bulb" size={20} /><span>{n}</span></li>)}</ul></div>}
          <div className="row-wrap"><span className="muted">Try it</span>{(Object.keys(EXTRA) as Extra[]).map((x) => <Button key={x} size="small" colour="quiet" disabled={busy !== null || !enough} onClick={() => void rewrite(x)}>{busy === x ? "Writing" : EXTRA[x]}</Button>)}</div>
          <p className="muted small">AI can be wrong. Check every fact, name and number before you send it.</p></div>}
      </div>
      {!ai.ready && !ai.checking && <p className="muted small">These checks run on your device, and your message goes nowhere. For two full rewrites, <Link href="/settings#ai">connect the free AI</Link>.</p>}
    </section>
  );
}
