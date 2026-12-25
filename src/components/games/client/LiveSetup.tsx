"use client";
import { useMemo } from "react";
import { Animal } from "@/components/art/Animal";
import { Bubble, Button, Icon, LinkButton, Notice, Toggle } from "@/components/ui";
import type { Persona, Scenario } from "@/content/schema";
import { useProfile } from "@/store/store";
import { firstName, MOOD_INFO } from "./logic";
import { factsFrom } from "./live";
import type { Practice } from "./usePractice";
import s from "./live.module.css";

interface Props { practice: Practice; persona: Persona; setPersona: (p: Persona) => void; scenario?: Scenario; setScenario: (s?: Scenario) => void; voice: boolean; setVoice: (v: boolean) => void; tips: boolean; setTips: (v: boolean) => void; onStart: () => void }
/** Choose who to call and what about. */
export function LiveSetup({ practice, persona, setPersona, scenario, setScenario, voice, setVoice, tips, setTips, onStart }: Props) {
  const me = useProfile(), known = useMemo(() => Object.keys(factsFrom(me)).length, [me]);
  const theirs = practice.scenarios.filter((x) => x.persona === persona.id), name = firstName(persona);
  const people = [...practice.personas].sort((a, b) => a.difficulty - b.difficulty);
  return (
    <div className="stack-l">
      <section className="stack">
        <h2>Who do you want to call?</h2>
        <div className={s.cast} role="group" aria-label="Practice clients">
          {people.map((p) => <button key={p.id} type="button" className={s.person} aria-pressed={p.id === persona.id} onClick={() => { setPersona(p); setScenario(undefined); }}>
            <Animal name={p.animal} mood={p.id === persona.id ? "happy" : "calm"} size={66} /><strong>{firstName(p)}</strong><span className="muted small">{MOOD_INFO[p.mood].label}</span>
          </button>)}
        </div>
        <Bubble tail="none" className={s.about}><strong>{persona.name}</strong><p className="muted">{persona.role}, {persona.business}</p><p><b>Wants:</b> {persona.wants}</p><p><b>Worries about:</b> {persona.worries}</p></Bubble>
      </section>
      <section className="stack">
        <h2>What is the call about?</h2>
        <div className={s.topics} role="group" aria-label="Topic">
          <Topic on={!scenario} title="Open call" line="Introduce yourself and see where it goes." onClick={() => setScenario(undefined)} />
          {theirs.map((x) => <Topic key={x.id} on={scenario?.id === x.id} title={x.title} line={x.goal} onClick={() => setScenario(x)} />)}
        </div>
      </section>
      <section>
        <Toggle label={`Hear ${name} speak`} on={voice} onChange={setVoice} />
        <Toggle label="Coach tips" hint="A short note under each line you say" on={tips} onChange={setTips} />
      </section>
      {known === 0 && <Notice icon="user">{name} knows nothing about your business yet. <LinkButton href="/my-story" colour="plain" size="small">Fill in My Story</LinkButton></Notice>}
      <div className={s.go}><Button size="big" wide colour="gum" icon="mic" onClick={onStart}>Call {name}</Button></div>
      <p className="muted small">{name} is an invented practice client, played by AI. Your words{known ? " and your My Story answers" : ""} go to the AI service, so leave out private details about real clients.</p>
    </div>
  );
}
function Topic({ on, title, line, onClick }: { on: boolean; title: string; line: string; onClick: () => void }) {
  return <button type="button" className={s.topic} aria-pressed={on} onClick={onClick}><span className={s.tick}>{on && <Icon name="check" size={18} />}</span><span><strong>{title}</strong><span className="muted small">{line}</span></span></button>;
}
