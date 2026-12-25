"use client";
/** More things the coaches noticed. Each coach speaks in a coloured bubble; the colour and the coach change with the message. */
import Link from "next/link";
import { Animal, type Mood } from "@/components/art/Animal";
import { coachAnimal } from "@/components/art/CoachSays";
import { Icon, IconButton, tone, type Colour } from "@/components/ui";
import { COACHES } from "@/engine/coaches";
import type { Insight, InsightKind } from "@/engine/stuck";
import { useStore } from "@/store/store";
import { fromToday } from "./day";
import s from "./banners.module.css";

const MOOD: Record<Insight["tone"], Mood> = { stuck: "thinking", warn: "calm", good: "happy", challenge: "wow" };
const COLOUR: Record<InsightKind, Colour> = { "repeat-miss": "bottlebrush", leech: "bottlebrush", structure: "lagoon", "cannot-produce": "lagoon", plateau: "wattle", rushing: "wattle", slow: "wattle", streak: "wattle", avoid: "wattle", "tired-words": "jacaranda", challenge: "jacaranda", fillers: "reef", pace: "reef", fading: "jacaranda", win: "gum" };
export function Banners({ list }: { list: Insight[] }) {
  const dismiss = useStore((st) => st.dismiss);
  if (!list.length) return null;
  return (
    <section className={s.tips} aria-labelledby="noticed">
      <h2 id="noticed" className={s.head}>Your coaches noticed</h2>
      <ul className={s.list}>
        {list.map((i) => (
          <li key={i.id} className={s.item} style={tone(COLOUR[i.kind])}>
            <Animal name={coachAnimal(i.coach)} mood={MOOD[i.tone]} size={64} title={COACHES[i.coach].name} />
            <div className={s.say}>
              <h3>{i.title}</h3>
              <p>{i.detail} {i.fix}</p>
              <Link href={fromToday(i.action.href)}>{i.action.label}<Icon name="chevron" size={20} /></Link>
              <IconButton name="x" size={20} label={`Hide this tip: ${i.title}`} className={s.close} onClick={() => dismiss(i.id)} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
