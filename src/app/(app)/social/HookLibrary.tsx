"use client";
import { useState } from "react";
import { Button, ChipButton, Empty, SaveButton, SayButton, type Colour } from "@/components/ui";
import { tint } from "@/components/accent/sounds";
import type { Domain, Hook, TrendWord } from "@/content/schema";
import { MakeHook } from "./MakeHook";
import { patternParts } from "./checks";
import s from "./social.module.css";

export const HOOK_TYPE: Record<Hook["type"], { label: string; colour: Colour }> = {
  question: { label: "Question", colour: "reef" }, number: { label: "Number", colour: "wattle" }, mistake: { label: "Mistake", colour: "bottlebrush" }, story: { label: "Story", colour: "jacaranda" },
  contrast: { label: "Contrast", colour: "lagoon" }, "how-to": { label: "How to", colour: "gum" }, myth: { label: "Myth", colour: "bottlebrush" }, promise: { label: "Promise", colour: "reef" },
};
const AREAS: Record<Domain, string> = { ai: "AI", marketing: "Marketing", web: "Web and apps", care: "Care", general: "Any business" };
const PAGE = 10;

/** Hooks shown the way people meet them: as a post. Weak version below, pattern ready to reuse. */
export function HookLibrary({ hooks, trends }: { hooks: Hook[]; trends: TrendWord[] }) {
  const [type, setType] = useState<Hook["type"] | "">(""), [area, setArea] = useState<Domain | "">(""), [n, setN] = useState(PAGE), [making, setMaking] = useState<Hook | null>(null);
  const shown = mix(hooks.filter((h) => (!type || h.type === type) && (!area || h.domain === area)));
  const filter = (f: () => void) => { f(); setN(PAGE); };
  return (
    <section className="stack" aria-label="Hook library">
      <div className="stack-s">
        <div className={s.filters} role="group" aria-label="Type of hook"><ChipButton on={!type} onClick={() => filter(() => setType(""))}>All types</ChipButton>{(Object.keys(HOOK_TYPE) as Hook["type"][]).map((t) => <ChipButton key={t} on={type === t} onClick={() => filter(() => setType(type === t ? "" : t))}>{HOOK_TYPE[t].label}</ChipButton>)}</div>
        <div className={s.filters} role="group" aria-label="Business area"><ChipButton on={!area} onClick={() => filter(() => setArea(""))}>All areas</ChipButton>{(Object.keys(AREAS) as Domain[]).map((d) => <ChipButton key={d} on={area === d} onClick={() => filter(() => setArea(area === d ? "" : d))}>{AREAS[d]}</ChipButton>)}</div>
      </div>
      <p className="muted small" role="status">{shown.length} {shown.length === 1 ? "hook" : "hooks"}</p>
      {shown.length === 0 && <Empty title="No hook for this mix yet" action={<Button colour="quiet" onClick={() => { setType(""); setArea(""); }}>Show all hooks</Button>}>Choose another area. The pattern works for any business.</Empty>}
      <ul className={s.posts}>
        {shown.slice(0, n).map((h) => (
          <li key={h.id} className={s.post} style={tint(HOOK_TYPE[h.type].colour)}>
            <div className={s.cover}><span className={s.kind}>{HOOK_TYPE[h.type].label}</span><p className={s.strong}>{h.strong}</p><span className={s.say}><SayButton text={h.strong} /><SaveButton id={h.id} what="hook" /></span></div>
            <div className={s.under}>
              <p className={s.weak}><span>Weak:</span> {h.weak}</p>
              <p>{h.why}</p>
              <p className={s.pattern}>{patternParts(h.pattern).map((p, i) => ("text" in p ? <span key={i}>{p.text}</span> : <span key={i} className={s.blank}>{p.blank}</span>))}</p>
              <Button colour="quiet" size="small" icon="pen" onClick={() => setMaking(h)}>Make my own</Button>
            </div>
          </li>
        ))}
      </ul>
      {n < shown.length && <Button colour="quiet" onClick={() => setN(n + PAGE)}>Show {Math.min(PAGE, shown.length - n)} more</Button>}
      <MakeHook hook={making} trends={trends} onClose={() => setMaking(null)} />
    </section>
  );
}
/** Deal the types out in turn, so the list never shows ten questions in a row. */
function mix(list: Hook[]): Hook[] {
  const by = new Map<string, Hook[]>();
  for (const h of list) (by.get(h.type) ?? by.set(h.type, []).get(h.type)!).push(h);
  const lanes = [...by.values()], out: Hook[] = [];
  for (let i = 0; out.length < list.length; i++) for (const l of lanes) if (l[i]) out.push(l[i]!);
  return out;
}
