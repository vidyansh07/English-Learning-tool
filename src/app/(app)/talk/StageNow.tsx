"use client";
/** Free talk, right on the page: a topic, a length, the microphone and the scorecard. */
import { useEffect, useRef, useState } from "react";
import { Animal, type Mood } from "@/components/art/Animal";
import { Bubble, Button, Segmented } from "@/components/ui";
import { NewBadges } from "@/components/exercise/NewBadges";
import { Scorecard } from "@/components/talk/Scorecard";
import { notClear } from "@/components/talk/reasons";
import { TalkBox, type Spoken } from "@/components/talk/TalkBox";
import { TooShort } from "@/components/games/speaking/GameParts";
import { useAnswer, type Answer } from "@/components/games/speaking/hooks";
import { pickTopic, type Topic } from "@/components/games/speaking/topics";
import { fillSlots } from "@/content/slots";
import type { TalkReport } from "@/engine/speech";
import { useFacts } from "@/lib/useFacts";
import { useSettings, useStore } from "@/store/store";
import { TopicSheet } from "./TopicSheet";
import s from "./talk-home.module.css";

type Length = "30" | "60" | "120";
export interface Choice { id: string; text: string; start?: string }

/** Only the AI coach reads every sentence, so only its score can promise "ready for a client". */
const cheer = (r: TalkReport, checked: number | null) => (checked === null && notClear(r) ? "I heard words, but I could not follow the idea yet." : checked === null && r.words < 25 ? "That was short. Tell me a little more." : byScore(checked ?? r.overall, checked !== null));
const byScore = (n: number, checked: boolean) => (n >= 85 && checked ? "Ready for a client. Say it to a real one this week." : n >= 70 ? "Solid. I could follow you. Fix one thing, then say it once more." : n >= 50 ? "The idea came through. Fix one thing and go again." : "A first draft. Every good talk starts as one.");

export function StageNow() {
  const profile = useFacts(), { timers } = useSettings(), answer = useAnswer(), box = useRef<HTMLDivElement>(null);
  const show = (t: Topic): Choice => ({ id: t.id, text: fillSlots(t.text, profile), start: fillSlots(t.start, profile) });
  const another = (old?: string) => show(pickTopic({ profile, avoid: [...(old ? [old] : []), ...useStore.getState().talks.slice(-25).map((t) => t.title)] }));
  const [topic, setTopic] = useState<Choice>(() => another()), [length, setLength] = useState<Length>("60"), [sheet, setSheet] = useState(false);
  const [live, setLive] = useState(false), [short, setShort] = useState(false), [result, setResult] = useState<Answer | null>(null), [checked, setChecked] = useState<number | null>(null), quiet = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(quiet.current), []);

  const onLive = (_: string, seconds: number) => {
    if (!seconds) return; // typing
    setLive(true); setShort(false);
    clearTimeout(quiet.current); quiet.current = setTimeout(() => setLive(false), 900); // the light goes off when the microphone does
  };
  const done = (spoken: Spoken) => {
    setLive(false);
    const a = answer(spoken, { game: "free-talk", title: topic.text });
    if (!a) { setShort(true); return; }
    setChecked(null); setResult(a); box.current?.scrollIntoView({ block: "start" });
  };
  const again = (next?: Choice) => { if (next) setTopic(next); setResult(null); setShort(false); box.current?.scrollIntoView({ block: "start" }); };
  const mood: Mood = result ? ((checked ?? result.report.overall) >= 70 ? "wow" : "happy") : live ? "calm" : "happy";

  return (
    <section ref={box} className={`${s.theatre} ${live ? s.lit : ""} ${result ? s.scored : ""}`} aria-label="Talk now">
      <div className={s.scene}>
        <span className={s.beam} aria-hidden />
        <Bubble tail="none" className={s.speech}>
          {result ? <p className={s.prompt} role="status">{cheer(result.report, checked)}</p> : <>
            <h2 className={s.prompt}>{topic.text}</h2>
            {topic.start && <p className="muted" style={{ marginTop: 6 }}>Start with: &ldquo;{topic.start}&rdquo;</p>}
          </>}
          {!live && !result && <div className={s.tools}><Button colour="plain" size="small" icon="shuffle" onClick={() => setTopic(another(topic.id))}>Another topic</Button><Button colour="plain" size="small" icon="pen" onClick={() => setSheet(true)}>Choose</Button></div>}
        </Bubble>
        <div className={s.kooka}><Animal name="kookaburra" mood={mood} size={result ? 96 : 148} title="Kooka" /></div>
        <span className={s.floor} aria-hidden />
        <span className={s.curtain} aria-hidden />
      </div>
      <div className={s.apron}>
        {result ? <Scorecard report={result.report} spoken={result.spoken} task={topic.text} onChecked={setChecked} badges={<NewBadges />} actions={<><Button icon="shuffle" onClick={() => again(another(topic.id))}>New topic</Button><Button colour="quiet" icon="refresh" onClick={() => again()}>Same topic again</Button></>} /> : <>
          {timers && <div className={live ? s.hush : ""}><Segmented<Length> label="How long?" value={length} onChange={setLength} options={[{ value: "30", label: "30 seconds" }, { value: "60", label: "1 minute" }, { value: "120", label: "2 minutes" }]} /></div>}
          <TalkBox key={topic.id} maxSeconds={timers ? Number(length) : undefined} onLive={onLive} onDone={done} startLabel="Tap and talk. Mistakes are welcome here." />
          <TooShort show={short} />
        </>}
      </div>
      <TopicSheet open={sheet} onClose={() => setSheet(false)} onPick={(c) => { setTopic(c); setShort(false); setSheet(false); }} show={show} />
    </section>
  );
}
