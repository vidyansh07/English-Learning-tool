"use client";
import { useState } from "react";
import { CoachSays } from "@/components/art/CoachSays";
import { TalkBox, type Spoken } from "@/components/talk/TalkBox";
import { Button } from "@/components/ui";
import { useCanTalk } from "@/components/games/client/useCanTalk";
import { useProfile } from "@/store/store";
import { readyFacts } from "@/engine/facts/checks";
import s from "./exam.module.css";

export function MicCheck({ onReady, onWritten }: { onReady: () => void; onWritten: () => void }) {
  const me = useProfile(), canTalk = useCanTalk(), [heard, setHeard] = useState<Spoken | null>(null), [n, setN] = useState(0);
  return (
    <div className={s.middle}>
      <CoachSays coach="roo" mood={heard ? "wow" : "calm"} size={104}>{heard ? <><strong className={s.lead}>I heard you</strong><p>Is this close to what you said? A small mistake is fine.</p></> : <><strong className={s.lead}>Say this to test the microphone</strong><p>Good morning. My name is {readyFacts(me).name ?? "Sam"}, and I am ready to start.</p></>}</CoachSays>
      {heard ? <>
        <p className={s.heard}>{heard.text}</p>
        <div className="stack-s"><Button size="big" wide colour="gum" onClick={onReady}>Yes, start the test</Button><Button colour="quiet" wide icon="refresh" onClick={() => { setHeard(null); setN(n + 1); }}>Test the microphone again</Button></div>
      </> : canTalk && <TalkBox key={n} voiceOnly onDone={setHeard} maxSeconds={12} startLabel="Tap and say the sentence" />}
      <Button colour="plain" icon="pen" onClick={onWritten}>Take the written version instead</Button>
    </div>
  );
}
