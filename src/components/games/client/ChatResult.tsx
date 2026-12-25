"use client";
import { Animal } from "@/components/art/Animal";
import { Celebrate } from "@/components/art/Celebrate";
import { GameResult } from "@/components/games/GameFrame";
import { Button, Icon, LinkButton, SayButton } from "@/components/ui";
import type { Persona, Scenario } from "@/content/schema";
import { gameById } from "@/engine/games";
import { faceFor, firstName, trustAfter, trustColour, WIN_TRUST, type Answer } from "./logic";
import s from "./client.module.css";

export function ChatResult({ scenario, persona, answers, exitHref, onAgain, onOther, onContinue }: { scenario: Scenario; persona: Persona; answers: Answer[]; exitHref: string; onAgain: () => void; onOther: () => void; onContinue?: () => void }) {
  const trust = trustAfter(answers), won = trust >= WIN_TRUST, name = firstName(persona);
  const strong = answers.filter((a) => a.quality === 2).length;
  const keep = scenario.turns.map((t, i) => ({ asked: t.client, best: t.options.find((o) => o.quality === 2)!, answer: answers[i]! }));
  const missed = keep.filter((k) => k.answer.quality < 2), found = keep.filter((k) => k.answer.quality === 2);
  return (
    <>
      {won && <Celebrate />}
      <GameResult game={gameById("client-chat")!} mood={won ? "wow" : "thinking"} sound={won ? "win" : "lose"} exitHref={exitHref} onAgain={onAgain} onContinue={onContinue}
        title={won ? `You won ${name}'s trust` : `${name} is not ready yet`}
        line={won ? (missed.length ? "Take the lines you missed with you. They are below." : (answers.some((a) => a.own) ? "You covered every point the client needed to hear." : "Every reply was the strongest one.")) : `You needed ${WIN_TRUST} trust. The stronger lines are below, so try them in the next round.`}
        stats={[{ label: "Trust", value: trust, colour: trustColour(trust) }, { label: "Strong replies", value: `${strong} of ${answers.length}`, colour: "lagoon" }]}>
        <div className="stack-l">
          <div className={s.ending}><Animal name={persona.animal} mood={faceFor(trust)} size={92} title={name} /><p>{won ? scenario.win : scenario.lose}</p></div>
          <section className="stack">
            <h3>{missed.length ? "Lines to take with you" : "Lines to keep"}</h3>
            <Lines list={missed.length ? missed : found} />
            {missed.length > 0 && found.length > 0 && <details className={s.more}><summary>{found.length === 1 ? "The strong line you found" : `The ${found.length} strong lines you found`}<Icon name="down" size={20} /></summary><Lines list={found} /></details>}
          </section>
          {!onContinue && <div className="row-wrap" style={{ justifyContent: "center" }}><Button colour="quiet" size="small" icon="chat" onClick={onOther}>Choose another call</Button><LinkButton colour="plain" size="small" icon="mic" href={`/play/role-play?persona=${persona.id}&id=${scenario.id}`}>Try {name} live with AI</LinkButton></div>}
        </div>
      </GameResult>
    </>
  );
}

interface Kept { asked: string; best: { text: string }; answer: Answer }
function Lines({ list }: { list: Kept[] }) {
  return <ul className={s.keep}>{list.map((k) => <li key={k.asked}><p className="muted small">{k.asked}</p><div className="between"><p><strong>{k.best.text}</strong></p><SayButton text={k.best.text} slow /></div>{k.answer.quality === 2 && <span className={s.found}><Icon name="check" size={18} />{k.answer.own ? "You covered this" : "You chose this"}</span>}</li>)}</ul>;
}
