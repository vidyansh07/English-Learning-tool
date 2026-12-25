"use client";
import { useEffect, useState } from "react";
import { Animal } from "@/components/art/Animal";
import { coachAnimal } from "@/components/art/CoachSays";
import { Icon, tone } from "@/components/ui";
import { COACHES } from "@/engine/coaches";
import { speak } from "@/lib/speech/tts";
import { useSettings, useStore } from "@/store/store";
import { coachOf, labelOf, colourOf, sayExercise, sayOf, tipOf, type FeedCard } from "./feed-data";
import { FeedFace } from "./FeedFace";
import { QuickSay } from "./QuickSay";
import s from "./feed.module.css";

/** One full-height card: the idea on top, coach and actions near the thumb. */
export function FeedSlide({ card, active }: { card: FeedCard; active: boolean }) {
  const { noAudio, noMic } = useSettings(), answer = useStore((st) => st.answer), save = useStore((st) => st.toggleSaved), saved = useStore((st) => (st.saved[card.item.id] ?? 0) > 0);
  const [saying, setSaying] = useState(false), [open, setOpen] = useState(card.kind !== "recall"), coach = coachOf(card), text = sayOf(card);
  useEffect(() => { if (!active) setSaying(false); }, [active]);
  return (
    <div className={s.card} data-kind={card.kind} style={tone(colourOf(card))}>
      <div className={s.face}><h2 className={s.label}>{labelOf(card)}</h2><FeedFace card={card} onPeek={() => { setOpen(true); if (!noAudio) void speak(text); }} /></div>
      <div className={s.foot}>
        <div className={s.coach}><p className={s.tip}>{open ? tipOf(card) : "Try first. The answer sticks better when you had to look for it."}</p><Animal name={coachAnimal(coach)} mood={saved ? "happy" : "calm"} size={84} title={COACHES[coach].name} /></div>
        <div className={s.rail}>
          {!noAudio && <button type="button" onClick={() => void speak(text)} disabled={!open}><span><Icon name="volume" size={26} /></span>Listen</button>}
          {!noMic && <button type="button" onClick={() => setSaying(true)}><span><Icon name="mic" size={26} /></span>Say it</button>}
          <button type="button" aria-pressed={saved} onClick={() => save(card.item.id)}><span><Icon name="heart" size={26} /></span>{saved ? "Saved" : "Save"}</button>
        </div>
      </div>
      {saying && <QuickSay text={text} secret={!open} onClose={() => setSaying(false)} onScore={(score, ms) => { const { ex, noCard } = sayExercise(card); answer(ex, { score, ms }, { game: "feed", noCard }); }} />}
    </div>
  );
}
