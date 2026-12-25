"use client";
import { useState } from "react";
import { Celebrate } from "@/components/art/Celebrate";
import { GameResult } from "@/components/games/GameFrame";
import { TalkResult } from "@/components/games/speaking/TalkResult";
import type { Spoken } from "@/components/talk/TalkBox";
import { Button, Chip, Icon } from "@/components/ui";
import type { Persona, Scenario } from "@/content/schema";
import { gameById } from "@/engine/games";
import type { TalkReport } from "@/engine/speech";
import type { LiveCall } from "./live";
import { firstName, trustColour, trustWord } from "./logic";
import s from "./live.module.css";
import c from "./client.module.css";

export function LiveResult({ call, persona, scenario, spoken, report, exitHref, onAgain, onOther, onContinue }: { call: LiveCall; persona: Persona; scenario?: Scenario; spoken: Spoken; /** Null when there were too few words to score. */ report: TalkReport | null; exitHref: string; onAgain: () => void; onOther: () => void; onContinue?: () => void }) {
  const name = firstName(persona), yes = call.outcome === "yes", no = call.outcome === "no", share = { exitHref, onAgain, onContinue };
  const title = yes ? `${name} said yes` : no ? `${name} said no this time` : `You spoke with ${name}`;
  const script = call.lines.length > 1 && <details className={c.more}><summary>Read the whole call<Icon name="down" size={20} /></summary><ol className={s.script}>{call.lines.map((l, i) => <li key={i} className={l.who === "you" ? s.mine : undefined}><strong>{l.who === "you" ? "You" : name}</strong><p>{l.text}</p>{l.tip && <p className="muted small">{l.tip}</p>}</li>)}</ol></details>;
  const other = !onContinue && <div className="center"><Button colour="quiet" size="small" icon="user" onClick={onOther}>Call somebody else</Button></div>;
  if (!report) return <GameResult game={gameById("role-play")!} title={title} line="That call was too short to score. Give a few full sentences next time." mood="thinking" sound={null} {...share} below={<div className="stack">{script}{other}</div>} />;
  return (
    <>
      {yes && <Celebrate />}
      <TalkResult coach="kooka" client={{ animal: persona.animal, name: persona.name }} mood={yes ? "wow" : call.trust >= 50 ? "happy" : "oops"} sound={yes ? "win" : no ? "lose" : null} title={title} {...share}
        line={yes ? "Trust and English are two different things. The score below is about your English in this call." : no ? "A no in practice costs nothing. The score below is about your English in this call." : "The call ended without a decision. Next time, finish with one clear next step. The score below is about your English."}
        facts={<Chip colour={trustColour(call.trust)}>Trust {call.trust}: {trustWord(call.trust).toLowerCase()}</Chip>}
        report={report} spoken={spoken} task={`A live call with ${persona.name}, ${persona.role}. ${scenario ? `Goal: ${scenario.goal}` : "A first call about working together."}`.slice(0, 500)}
        below={<>{script}{other}</>} />
    </>
  );
}
