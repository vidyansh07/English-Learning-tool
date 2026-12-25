"use client";
/** One answer in a call, by voice or typing. Unlike a bare TalkBox it remembers the choice for the next turn. */
import { useEffect, useRef, useState } from "react";
import { TalkBox, type Spoken } from "@/components/talk/TalkBox";
import { Button, TextArea } from "@/components/ui";
import { useSettings } from "@/store/store";
import { useCanTalk } from "./useCanTalk";
import s from "./client.module.css";

export function AnswerBox({ typing, setTyping, onSay, maxSeconds, startLabel }: { typing: boolean; setTyping: (v: boolean) => void; onSay: (spoken: Spoken) => void; /** Only when timers are on in Settings. */ maxSeconds?: number; startLabel?: string }) {
  const canTalk = useCanTalk(), { timers } = useSettings(), [draft, setDraft] = useState("");
  const typedAt = useRef(0), box = useRef<HTMLDivElement>(null);
  // The box grows when words appear. Keep all of it on the screen.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let last = el.offsetHeight;
    const watch = new ResizeObserver(() => { if (el.offsetHeight > last) el.scrollIntoView({ block: "nearest" }); last = el.offsetHeight; });
    watch.observe(el);
    return () => watch.disconnect();
  }, [typing, canTalk]);

  if (typing || !canTalk) {
    const send = () => { const text = draft.trim(); if (text) onSay({ text, seconds: Math.max(5, (Date.now() - (typedAt.current || Date.now())) / 1000), typed: true }); };
    return (
      <form className="stack-s" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <div className={s.write}><TextArea label="Your answer" rows={2} value={draft} placeholder="Write it the way you speak" enterKeyHint="send" onChange={(e) => { typedAt.current ||= Date.now(); setDraft(e.target.value); }} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }} /></div>
        <div className="between"><Button type="submit" className="grow" disabled={!draft.trim()}>Say it</Button>{canTalk && <Button colour="quiet" icon="mic" onClick={() => setTyping(false)}>Speak</Button>}</div>
      </form>
    );
  }
  return (
    <div ref={box} className={s.compact}>
      <TalkBox onDone={onSay} maxSeconds={timers ? maxSeconds : undefined} startLabel={startLabel} voiceOnly />
      <Button colour="plain" size="small" icon="pen" className={s.typeInstead} onClick={() => setTyping(true)}>Type</Button>
    </div>
  );
}
