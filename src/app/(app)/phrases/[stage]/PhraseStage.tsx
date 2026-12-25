"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ChipButton, Hindi, Icon, IconButton, LinkButton, PageHead, SaveButton, SayButton } from "@/components/ui";
import { SayIt } from "@/components/accent/SayIt";
import { tint } from "@/components/accent/sounds";
import type { Domain, Phrase } from "@/content/schema";
import { makersFrom } from "@/engine/makers";
import type { ExerciseOf } from "@/engine/types";
import type { StageInfo } from "../stages";
import s from "../phrases.module.css";

const AREA: Record<Domain, string> = { ai: "AI", marketing: "Marketing", web: "Web and apps", care: "Care", general: "Any business" };

export function PhraseStage({ info, phrases, previous, next }: { info: StageInfo; phrases: Phrase[]; previous?: StageInfo; next?: StageInfo }) {
  const [area, setArea] = useState<Domain | "">(""), [open, setOpen] = useState(phrases[0]?.id ?? "");
  const areas = (Object.keys(AREA) as Domain[]).filter((d) => phrases.some((p) => p.domain === d));
  const shown = phrases.filter((p) => !area || p.domain === area);
  // A link from search or the saved list opens its phrase.
  useEffect(() => {
    const jump = () => { const id = decodeURIComponent(location.hash.slice(1)); if (!phrases.some((p) => p.id === id)) return; setArea(""); setOpen(id); setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: "start" }), 60); };
    jump(); window.addEventListener("hashchange", jump); return () => window.removeEventListener("hashchange", jump);
  }, [phrases]);
  return (
    <div className="stack" style={tint(info.colour)}>
      <PageHead title={info.title} back={{ href: "/phrases", label: "Client phrases" }}>{info.line}</PageHead>
      <div className={s.filters} role="group" aria-label="Business area"><ChipButton on={!area} onClick={() => setArea("")}>All {phrases.length}</ChipButton>{areas.map((d) => <ChipButton key={d} on={area === d} onClick={() => setArea(area === d ? "" : d)}>{AREA[d]}</ChipButton>)}</div>
      <ul className={s.phrases}>{shown.map((p) => <PhraseRow key={p.id} phrase={p} open={open === p.id} onToggle={() => setOpen(open === p.id ? "" : p.id)} />)}</ul>
      <div className={s.practise}><LinkButton href={`/play/echo?tag=stage:${info.id}`} size="big" wide icon="mic">Practise these phrases</LinkButton></div>
      <nav className={s.nav} aria-label="More moments">
        {previous ? <Link href={`/phrases/${previous.id}`}><Icon name="back" /><span><span className="muted small">Before</span><br />{previous.title}</span></Link> : <span />}
        {next && <Link href={`/phrases/${next.id}`} className={s.next}><span><span className="muted small">Next</span><br />{next.title}</span><Icon name="arrow" /></Link>}
      </nav>
    </div>
  );
}

function PhraseRow({ phrase: p, open, onToggle }: { phrase: Phrase; open: boolean; onToggle: () => void }) {
  const exercise = useMemo(() => (open ? (makersFrom({ phrases: [p] }).find((m) => m.kind === "say")?.make(Math.random) as ExerciseOf<"say"> | undefined) : undefined), [open, p]);
  return (
    <li id={p.id} className={`${s.phrase} ${open ? s.open : ""}`}>
      <div className={s.row}>
        <button type="button" className={s.toggle} aria-expanded={open} aria-controls={`${p.id}-more`} onClick={onToggle}><span className={s.text}>{p.text}</span><Hindi>{p.hindi}</Hindi></button>
        <span className={s.acts}>{!open && <SayButton text={p.text} />}<SaveButton id={p.id} what="phrase" /></span>
      </div>
      {open && (
        <div id={`${p.id}-more`} className={s.more}>
          <div className={s.swap}><span className="sr">Instead of: </span><Icon name="x" size={18} /><span>{p.insteadOf}</span></div>
          <div className={s.tip}><Icon name="bulb" size={20} /><span>{p.tip}</span></div>
          <SayIt text={p.text} exercise={exercise} game="phrases" quietText />
          <CopyLine text={p.text} />
        </div>
      )}
    </li>
  );
}
function CopyLine({ text }: { text: string }) {
  const [state, setState] = useState<"" | "done" | "failed">("");
  useEffect(() => { if (!state) return; const t = setTimeout(() => setState(""), 2200); return () => clearTimeout(t); }, [state]);
  return <div className={s.copy}><IconButton name={state === "done" ? "check" : "copy"} label="Copy phrase" onClick={() => navigator.clipboard.writeText(text).then(() => setState("done"), () => setState("failed"))} /><span role="status" className="muted small">{state === "done" ? "Copied. Paste it into your message." : state === "failed" ? "Could not copy. Select the text and copy it by hand." : "Copy for WhatsApp or email"}</span></div>;
}
