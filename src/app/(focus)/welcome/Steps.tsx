"use client";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { Animal, type AnimalName, type Mood } from "@/components/art/Animal";
import { useSay } from "@/components/games/memory/useSay";
import { Damaged } from "@/components/settings/Damaged";
import { domainsFrom } from "@/components/games/memory/schedule";
import { Bubble, Button, Field, Icon, Notice } from "@/components/ui";
import type { Domain } from "@/content/schema";
import { COACHES, type CoachId } from "@/engine/coaches";
import { capital } from "@/engine/text";
import { useAi } from "@/lib/ai";
import { PROBLEM_TEXT, useListen } from "@/lib/speech/listen";
import type { Settings } from "@/store/state";
import { useProfile, useSettings, useStore } from "@/store/store";
import s from "./welcome.module.css";

/** One turn of the conversation: Kooka speaks, you answer, one button moves on. */
export function Turn({ animal = "kookaburra", mood = "happy", say, reply, children, foot }: { animal?: AnimalName; mood?: Mood; say: ReactNode; /** What the learner has said so far, as their own bubble. */ reply?: ReactNode; children?: ReactNode; foot: ReactNode }) {
  return (
    <div className={s.turn}>
      <div className={s.says}><Bubble tail="none" className={s.bubble}>{say}</Bubble><Animal name={animal} mood={mood} size={148} title={animal === "kookaburra" ? "Kooka" : undefined} />{reply && <p className={s.reply} aria-live="polite">{reply}</p>}</div>
      <div className={s.answer}>{children}</div>
      <div className={s.foot}>{foot}</div>
    </div>
  );
}

const TEAM: { id: CoachId; job: string }[] = [{ id: "quill", job: "Grammar" }, { id: "platy", job: "Words" }, { id: "wombat", job: "Money" }, { id: "lyra", job: "Accent" }, { id: "roo", job: "Speed" }];
export function Hello({ onNext }: { onNext: () => void }) {
  return (
    <div className={s.turn}>
      <Damaged away />
      <div className={s.hello}>
        <Bubble tail="none" className={s.bubble}><h1>G'day. I'm Kooka.</h1><p>I help you explain your work to clients in clear English. You talk, we fix it together.</p></Bubble>
        <Animal name="kookaburra" mood="happy" size={210} title="Kooka the kookaburra" />
      </div>
      <div><p className="center"><strong>And this is your team</strong></p><ul className={s.team}>{TEAM.map(({ id, job }) => <li key={id}><Animal name={COACHES[id].animal.toLowerCase() as AnimalName} mood="calm" size={58} /><strong>{COACHES[id].name}</strong><span>{job}</span></li>)}</ul></div>
      <div className={s.foot}><Button size="big" wide onClick={onNext}>Let's start</Button><p className="center muted small">Used Kooka on another device? <Link href="/settings#sync">Bring your progress here</Link></p></div>
    </div>
  );
}

export function Name({ onNext }: { onNext: () => void }) {
  const saved = useProfile().name ?? "", setProfile = useStore((x) => x.setProfile), [name, setName] = useState(saved);
  const clean = capital(name.replace(/\s+/g, " ").trim());
  const done = () => { if (clean !== saved) setProfile({ name: clean }); onNext(); };
  return (
    <form className={s.form} onSubmit={(e) => { e.preventDefault(); done(); }}>
      <Turn mood={clean ? "happy" : "calm"} say={<><h1>{clean ? `Nice to meet you, ${clean}.` : "What should I call you?"}</h1><p>I use your name in your practice scripts.</p></>} reply={clean && <>Hi Kooka, I'm <strong>{clean}</strong>.</>} foot={<Button type="submit" size="big" wide>{clean ? "Continue" : "Continue without a name"}</Button>}>
        <Field label="Your first name" value={name} maxLength={30} autoComplete="given-name" autoCapitalize="words" enterKeyHint="next" onChange={(e) => setName(e.target.value)} hint="It stays on this device." />
      </Turn>
    </form>
  );
}

const WORK: { domain: Domain; label: string; line: string; build: string[] }[] = [
  { domain: "ai", label: "AI and automation", line: "Agents, chatbots, workflows", build: ["AI agents"] },
  { domain: "marketing", label: "Marketing", line: "Social media, ads, content", build: ["marketing campaigns"] },
  { domain: "web", label: "Websites and apps", line: "Sites, software, SaaS", build: ["websites", "apps"] },
  { domain: "care", label: "Care and NDIS", line: "Services, tools, clinics", build: ["tools for care teams"] },
  { domain: "general", label: "Something else", line: "You type it", build: [] },
];
const list = (x: string[]) => (x.length < 2 ? x.join("") : `${x.slice(0, -1).join(", ")} and ${x.at(-1)}`);
export function Work({ onNext }: { onNext: () => void }) {
  const profile = useProfile(), setProfile = useStore((x) => x.setProfile);
  const [picked, setPicked] = useState<Domain[]>(() => domainsFrom({ service: profile.service })), [own, setOwn] = useState("");
  // Words the learner wrote in My Story are theirs: keep them unless they pick something new here.
  const [touched, setTouched] = useState(false);
  const service = !touched && profile.service ? profile.service : list([...WORK.filter((w) => picked.includes(w.domain)).flatMap((w) => w.build), ...(picked.includes("general") && own.trim() ? [own.trim()] : [])]);
  const flip = (d: Domain) => { setTouched(true); setPicked(picked.includes(d) ? picked.filter((x) => x !== d) : [...picked, d]); };
  return (
    <Turn mood="thinking" say={<><h1>What do you sell{profile.name ? `, ${profile.name}` : ""}?</h1><p>Pick all that fit. Your stories and role-plays will be about this.</p></>} reply={service && <>We build <strong>{service}</strong>.</>} foot={<Button size="big" wide onClick={() => { if (touched && service) setProfile({ service }); onNext(); }}>Continue</Button>}>
      <div className={s.work} role="group" aria-label="What you sell">{WORK.map((w) => <button key={w.domain} type="button" aria-pressed={picked.includes(w.domain)} onClick={() => flip(w.domain)}><span><strong>{w.label}</strong><span>{w.line}</span></span><span className={s.tick}>{picked.includes(w.domain) && <Icon name="check" size={18} />}</span></button>)}</div>
      {picked.includes("general") && <Field label="We build or sell …" value={own} maxLength={80} placeholder="kitchens and bathrooms" onChange={(e) => { setTouched(true); setOwn(e.target.value); }} />}
      <p className="muted small center">You can change the words any time in My Story.</p>
    </Turn>
  );
}

const TIMES: { min: Settings["dailyMinutes"]; line: string }[] = [{ min: 5, line: "One quick mix and one short talk" }, { min: 15, line: "Your weak point, a mix, a lesson and a talk" }, { min: 30, line: "Adds a practice client and listening" }, { min: 60, line: "Adds the Business Speaking Test" }];
export function Time({ onNext }: { onNext: () => void }) {
  const { dailyMinutes } = useSettings(), setSettings = useStore((x) => x.setSettings);
  return (
    <Turn mood="calm" say={<><h1>How long is a normal day's practice?</h1><p>Small and often beats long and rare. You can change this in Settings.</p></>} reply={<><strong className="num">{dailyMinutes} minutes</strong> a day works for me.</>} foot={<Button size="big" wide onClick={onNext}>Continue</Button>}>
      <fieldset className={s.times}><legend className="sr">Minutes a day</legend>{TIMES.map((t) => <label key={t.min}><input type="radio" name="min" checked={dailyMinutes === t.min} onChange={() => setSettings({ dailyMinutes: t.min })} /><span className={s.min}><strong className="num">{t.min}</strong>min</span><span>{t.line}</span></label>)}</fieldset>
    </Turn>
  );
}

export function Sound({ onNext, heard }: { onNext: () => void; heard: (ok: boolean) => void }) {
  const { name } = useProfile(), say = useSay(), ai = useAi(), l = useListen({ aiReady: ai.speech, record: false });
  const [ear, setEar] = useState<"" | "asked" | "yes" | "no">(""), [text, setText] = useState("");
  const on = l.state === "listening", line = name ? `Hello, my name is ${name}.` : "Hello, nice to meet you.";
  useEffect(() => { if (say.failed) setEar("no"); }, [say.failed]);
  const finish = async () => { const h = await l.stop(); if (h.text.trim()) setText(h.text.trim()); };
  useEffect(() => { if (l.kept === "words") void finish(); }, [l.kept]); // eslint-disable-line react-hooks/exhaustive-deps
  // Eight seconds is plenty for one short line.
  useEffect(() => { if (on && l.seconds > 8) void finish(); }); // eslint-disable-line react-hooks/exhaustive-deps
  const play = () => { setEar("asked"); void say.play([`G'day${name ? ` ${name}` : ""}. Can you hear me?`]); };
  const move = () => { heard(ear !== "no"); l.cancel(); say.stop(); onNext(); };
  return (
    <Turn animal="lyrebird" mood={ear === "yes" && text ? "wow" : "calm"} say={<><h1>Can we hear each other?</h1><p>I'm Lyra, your accent coach. This check takes ten seconds, and you can leave it out.</p></>} foot={<Button size="big" wide onClick={move}>{text || ear === "yes" ? "Continue" : "Continue without the check"}</Button>}>
      <section className={s.check} data-ok={ear === "yes" || undefined}>
        <button type="button" className={s.checkBtn} style={{ "--c": "var(--reef)", "--on": "var(--reef-on)" } as CSSProperties} aria-label="Play a hello" disabled={on || l.state === "starting"} onClick={play}><Icon name={ear === "yes" ? "check" : "volume"} size={30} /></button>
        <div className="grow" aria-live="polite">{ear === "yes" ? <strong>Your sound works.</strong> : ear === "no" ? <><strong>No sound today</strong><p className="muted small">Turn up the volume and switch off silent mode, then try again. Kooka also works without sound.</p></> : ear === "asked" ? <><strong>Did you hear me?</strong><div className="row-wrap" style={{ marginTop: 6 }}><Button size="small" onClick={() => setEar("yes")}>Yes</Button><Button size="small" colour="quiet" onClick={() => { say.stop(); setEar("no"); }}>No</Button></div></> : <><strong>Hear me say hello</strong><p className="muted small">Tap the speaker.</p></>}</div>
      </section>
      <section className={s.check} data-ok={Boolean(text) || undefined}>
        <button type="button" className={`${s.checkBtn} ${on ? s.recording : ""}`} disabled={l.state === "starting" || l.state === "thinking" || (l.mode === "none" && !ai.checking)} aria-label={on ? "Stop" : "Start the microphone check"} onClick={() => (on ? void finish() : (say.stop(), setText(""), void l.start()))}><Icon name={on ? "stop" : text ? "check" : "mic"} size={30} /></button>
        <div className="grow" aria-live="polite">{text ? <><strong>I heard you.</strong><p className="muted">"{text}"</p></> : on ? <><strong>Listening. Say it now.</strong><p className="muted">{l.live || line}</p></> : <><strong>Say: "{line}"</strong><p className="muted small">{l.mode === "none" && !ai.checking ? "This browser cannot turn speech into text. You can type every answer instead." : "Tap the microphone. Your browser turns your voice into text, often with its own online service."}</p></>}</div>
      </section>
      {l.problem && !on && <Notice icon="info">{PROBLEM_TEXT[l.problem]}</Notice>}
    </Turn>
  );
}
