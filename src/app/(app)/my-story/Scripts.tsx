"use client";
/** Eight moments in a client talk. The client asks; your script is the answer. */
import { useEffect, useMemo, useRef, useState } from "react";
import { Animal } from "@/components/art/Animal";
import { useSay } from "@/components/games/memory/useSay";
import { Bubble, Button, Chip, Icon, LinkButton, Notice, Segmented } from "@/components/ui";
import type { Blueprint, Slot } from "@/content/schema";
import { fillSlots, SLOT_INFO } from "@/content/slots";
import { useProfile, useSettings, useStore } from "@/store/store";
import { hintsFor, readyFacts } from "@/engine/facts/checks";
import { AiWriter } from "./AiWriter";
import { Editor } from "./Editor";
import { blockedSlots, missingSlots, secondsFor, segments } from "./fill";
import s from "./my-story.module.css";
import { SCRIPTS, STEPS } from "./plan";

const CLIENTS = ["koala", "emu", "quokka", "possum", "galah", "penguin", "bilby", "cockatoo"] as const;

export function Scripts({ blueprints, onFacts }: { blueprints: Blueprint[]; onFacts: (step: number, slot?: Slot) => void }) {
  const profile = useProfile(), scripts = useStore((x) => x.scripts), saveScript = useStore((x) => x.saveScript), setProfile = useStore((x) => x.setProfile), { noAudio } = useSettings(), say = useSay();
  const [n, setN] = useState(0), [picked, setPicked] = useState<Record<string, string>>({ intro: "b-intro-thirty-seconds" }), [editing, setEditing] = useState(false), [copied, setCopied] = useState<"" | "ok" | "no">(""), [undo, setUndo] = useState<{ id: string; text: string } | null>(null);
  const part = SCRIPTS[n]!, id = picked[part.id] ?? part.versions[0]!.id, b = blueprints.find((x) => x.id === id)!;
  const own = scripts[id]?.text.trim() ?? "", parts = useMemo(() => segments(b.script, profile), [b, profile]), text = own || fillSlots(b.script, readyFacts(profile)), missing = own ? [] : missingSlots(parts);
  // An answer with the wrong shape would break the sentence around it, so the script keeps the example until it is fixed.
  const todo = own ? [] : blockedSlots(parts), used = [...new Set(own ? [] : parts.flatMap((p) => (p.slot && !p.sample ? [p.slot] : [])))], repaired = used.filter((k) => hintsFor(k, profile[k]!).some((h) => h.safe));
  const stepOf = (slot: Slot) => Math.max(0, STEPS.findIndex((x) => x.slots.includes(slot)));
  const strip = useRef<HTMLDivElement>(null);
  const reset = () => { say.stop(); setEditing(false); setCopied(""); };
  useEffect(() => { if (!copied) return; const t = setTimeout(() => setCopied(""), 2500); return () => clearTimeout(t); }, [copied]);
  useEffect(() => { const el = strip.current?.children[n] as HTMLElement | undefined; if (el && strip.current) strip.current.scrollTo({ left: el.offsetLeft - 60, behavior: "smooth" }); }, [n]);
  const copy = async () => { try { await navigator.clipboard.writeText(text); setCopied("ok"); } catch { setCopied("no"); } };
  const save = (t: string) => { setUndo(null); saveScript(id, t); setEditing(false); };
  return (
    <div className={s.scripts}>
      <div className={s.parts} ref={strip} role="group" aria-label="Moment in the talk">
        {SCRIPTS.map((p, i) => { const edited = p.versions.some((v) => scripts[v.id]?.text.trim()); return <button key={p.id} type="button" aria-pressed={i === n} onClick={() => { reset(); setN(i); }}>{p.name}{edited && <><Icon name="pen" size={16} /><span className="sr"> (edited by you)</span></>}</button>; })}
      </div>
      <section className={s.talk} aria-label={part.name} key={part.id}>
        <div className={s.client}><Animal name={CLIENTS[n % CLIENTS.length]!} mood="calm" size={84} /><Bubble className={s.asks}><span className="sr">The client asks: </span>{part.ask}</Bubble></div>
        <Segmented label="Version" value={id} onChange={(v) => { reset(); setPicked({ ...picked, [part.id]: v }); }} options={part.versions.map((v) => ({ value: v.id, label: v.label }))} />
        {editing ? <Editor key={id} text={text} onSave={save} onCancel={() => setEditing(false)} /> : <>
          <Bubble tail="none" className={s.answer}>
            <p className={s.script}>{own ? own : parts.map((p, i) => p.slot ? <span key={i} className={p.sample ? s.sample : s.mine}>{p.text}</span> : p.text)}</p>
            <div className={s.scriptMeta}>{own && <Chip colour="jacaranda" icon="pen">Your version</Chip>}<span className="muted num">{text.split(/\s+/).length} words, about {secondsFor(text)} seconds</span></div>
          </Bubble>
          {missing.length > 0 && <Notice icon="pen">Words with dots under them are examples. Add {missing.length > 3 ? `${missing.length} of your facts` : listOf(missing.map((m) => SLOT_INFO[m].label.toLowerCase()))} to make this script true. <button type="button" className={s.inlineLink} onClick={() => onFacts(stepOf(missing[0]!), missing[0])}>Add my facts</button></Notice>}
          {todo.length > 0 && <section className={s.slips} aria-label="Answers to fix">
            <h3>{todo.length === 1 ? "One answer does" : `${todo.length} answers do`} not fit this script yet</h3>
            <p className="small">You see an example in {todo.length === 1 ? "its" : "their"} place, so you never learn a broken sentence.</p>
            <ul>{todo.map((slot) => { const hint = hintsFor(slot, profile[slot]!)[0]!; return <li key={slot}><p><strong>{SLOT_INFO[slot].label}:</strong> {profile[slot]}</p><p className="muted small">{hint.text}</p>{hint.fix ? <button type="button" onClick={() => setProfile({ [slot]: hint.fix })}><span>Use "{hint.fix}"</span><Icon name="check" size={20} /></button> : <button type="button" onClick={() => onFacts(stepOf(slot), slot)}><span>Change this answer</span><Icon name="pen" size={20} /></button>}</li>; })}</ul>
          </section>}
          {repaired.length > 0 && <p className="muted small">Small repairs in this script: {listOf(repaired.map((k) => `"${readyFacts(profile)[k]}"`))}. <button type="button" className={s.inlineLink} onClick={() => setProfile(Object.fromEntries(repaired.map((k) => [k, readyFacts(profile)[k]])))}>Keep {repaired.length === 1 ? "it" : "them"} in my facts</button></p>}
          {say.failed && <Notice>This device could not play the voice. Read it aloud yourself.</Notice>}
          <div className={s.tools}>
            {!noAudio && <button type="button" onClick={() => (say.at >= 0 ? say.stop() : void say.play([text]))}><Icon name={say.at >= 0 ? "stop" : "volume"} />{say.at >= 0 ? "Stop" : "Listen"}</button>}
            <button type="button" onClick={() => void copy()}><Icon name={copied === "ok" ? "check" : "copy"} />{copied === "ok" ? "Copied" : "Copy"}</button>
            <button type="button" onClick={() => { say.stop(); setEditing(true); }}><Icon name="pen" />Edit</button>
          </div>
          <p className="sr" role="status">{copied === "ok" ? "Script copied." : ""}</p>
          {copied === "no" && <Notice>This browser did not allow copying. Press and hold the script to select it.</Notice>}
          <div className={s.practise}>
            {todo.length > 0 ? <Button size="big" wide icon="pen" onClick={() => onFacts(stepOf(todo[0]!), todo[0])}>Fix {todo.length === 1 ? "1 answer" : `${todo.length} answers`} first</Button> : <LinkButton href={`/play/brain-lock?id=${encodeURIComponent(own ? `mine:${id}` : id)}`} size="big" wide icon="lock">Learn it by heart</LinkButton>}
            <LinkButton href={`/blueprints/${id}`} colour="quiet" wide icon="mic">Speak it and get a score</LinkButton>
          </div>
          {own && <p className="muted small">Your version does not change when you change your facts. <button type="button" className={s.inlineLink} onClick={() => { setUndo({ id, text: own }); saveScript(id, ""); }}>Use the original again</button></p>}
          {undo?.id === id && !own && <Notice colour="jacaranda" icon="refresh">Your version is gone. <button type="button" className={s.inlineLink} onClick={() => { saveScript(id, undo.text); setUndo(null); }}>Bring it back</button></Notice>}
          <AiWriter key={`${id}ai`} blueprint={b} onUse={save} />
        </>}
      </section>
    </div>
  );
}
const listOf = (x: string[]) => (x.length < 2 ? x.join("") : `${x.slice(0, -1).join(", ")} and ${x.at(-1)}`);
