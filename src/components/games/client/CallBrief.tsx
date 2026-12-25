"use client";
import { Animal } from "@/components/art/Animal";
import { Bubble, Button, Chip, Icon, Segmented, Toggle } from "@/components/ui";
import type { Persona, Scenario } from "@/content/schema";
import { EFFORT, firstName, MOOD_INFO, stageName } from "./logic";
import s from "./client.module.css";

export type Mode = "pick" | "own";
export function CallBrief({ scenario, persona, mode, setMode, voice, setVoice, onStart, onOther }: { scenario: Scenario; persona: Persona; mode: Mode; setMode: (m: Mode) => void; voice: boolean; setVoice: (v: boolean) => void; onStart: () => void; /** Hidden when the call was chosen for the learner. */ onOther?: () => void }) {
  const mood = MOOD_INFO[persona.mood];
  return (
    <div className={s.brief}>
      <div className={s.briefHead}>
        <Animal name={persona.animal} size={104} title={persona.name} />
        <Bubble className="grow"><strong className={s.briefName}>{persona.name}</strong><p className="muted small">{persona.role}, {persona.business}</p></Bubble>
      </div>
      <div className="stack">
        <h2>{scenario.title}</h2>
        <div className="row-wrap"><Chip colour="lagoon">{stageName(scenario.stage)}</Chip><Chip colour={mood.colour}>{mood.label}</Chip><Chip>{EFFORT[scenario.level]}</Chip></div>
        <p className={s.briefText}>{scenario.brief}</p>
        <div className={s.goal}><Icon name="target" size={26} /><p><strong>Your goal</strong>{scenario.goal}</p></div>
      </div>
      <div className="stack">
        <Segmented label="How do you want to answer?" value={mode} onChange={setMode} options={[{ value: "pick", label: "Pick a reply" }, { value: "own", label: "Say it yourself" }]} />
        <p className="muted small">{mode === "pick" ? "Three replies each time. One of them is the strongest." : "Speak or type your own words. Kooka listens for the points the client needs. You can switch at any time."}</p>
        <Toggle label={`Hear ${firstName(persona)} speak`} on={voice} onChange={setVoice} />
        <Button size="big" wide colour="gum" onClick={onStart}>Start the call</Button>
        {onOther && <Button colour="plain" wide onClick={onOther}>Choose another call</Button>}
      </div>
    </div>
  );
}
