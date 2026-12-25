"use client";
/** One word and one phrase a day, the same on every device. The packs load after the page is up. */
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { Hindi, SaveButton, SayButton, Skeleton, tone } from "@/components/ui";
import { loadPacks } from "@/content/load";
import type { Phrase, WordEntry } from "@/content/schema";
import { fillSlots } from "@/content/slots";
import type { Day } from "@/engine/days";
import { pick, seeded } from "@/engine/random";
import { plain } from "@/engine/text";
import { useFacts } from "@/lib/useFacts";
import s from "./home.module.css";

export function DailyWords({ day }: { day: Day }) {
  const profile = useFacts(), [got, setGot] = useState<{ word: WordEntry; phrase: Phrase } | null>(null), [failed, setFailed] = useState(false);
  useEffect(() => {
    let on = true;
    loadPacks(["words", "phrases"]).then((l) => { if (on) setGot({ word: pick(l.words, seeded(`word:${day}`)), phrase: pick(l.phrases, seeded(`phrase:${day}`)) }); }, () => { if (on) setFailed(true); });
    return () => { on = false; };
  }, [day]);
  if (failed) return null; // offline before the first visit to these packs: the rest of the page is enough
  if (!got) return <div className={s.words}><Skeleton h={300} /><Skeleton h={300} /></div>;
  const { word, phrase } = got, line = fillSlots(phrase.text, profile), ex = word.examples[0]!;
  return (
    <div className={s.words}>
      <section className={s.daily} style={tone("jacaranda")} aria-labelledby="word">
        <h2 id="word">Word of the day</h2>
        <div><p className={s.big}>{word.word}</p><p style={{ marginTop: 6 }}><Hindi>{word.hindi}</Hindi></p></div>
        <p>It means {word.meaning.replace(/\.$/, "")}. Use it instead of &ldquo;{word.replaces[0]}&rdquo;.</p>
        <p className={s.example}>{marked(ex.text)}</p>
        <div className={s.tools}><SayButton text={`${word.word}. ${plain(ex.text)}`} label="Listen" slow /><SaveButton id={word.id} what={word.word} /><Link href={`/words/${word.id}`}>More about it</Link></div>
      </section>
      <section className={s.daily} style={tone("lagoon")} aria-labelledby="phrase">
        <h2 id="phrase">Phrase of the day</h2>
        <p className={s.quote}>&ldquo;{line}&rdquo;</p>
        <Hindi>{phrase.hindi}</Hindi>
        <p className={s.instead}>Instead of <del>{fillSlots(phrase.insteadOf, profile)}</del></p>
        <p className={s.example}>{phrase.tip}</p>
        <div className={s.tools}><SayButton text={line} label="Listen" slow /><SaveButton id={phrase.id} what="this phrase" /><Link href={`/phrases/${phrase.stage}`}>More like this</Link></div>
      </section>
    </div>
  );
}
/** Examples wrap the target word in double asterisks. */
function marked(text: string): ReactNode {
  return text.split("**").map((t, i) => (i % 2 ? <b key={i}>{t}</b> : t));
}
