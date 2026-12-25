"use client";
/** Posters show a small piece of each game, not an icon for it. Doors lead to the longer practice rooms. */
import Link from "next/link";
import type { ReactNode } from "react";
import { Animal, type AnimalName } from "@/components/art/Animal";
import { Icon, tone, type Colour } from "@/components/ui";
import { gameById } from "@/engine/games";
import p from "./posters.module.css";

const POSTERS: { id: string; colour: Colour; art: ReactNode }[] = [
  { id: "tick-talk", colour: "wattle", art: <div className={p.chips}><span className={p.on}><Icon name="check" size={16} />reliable</span><span className={p.on}><Icon name="check" size={16} />streamline</span><span>as a result</span><span>outcome</span></div> },
  { id: "filler-free", colour: "lagoon", art: <div className={p.jump}><span className={p.bird}><Animal name="kookaburra" mood="happy" size={58} /></span><span className={p.sand} /><span className={p.flag} /></div> },
  { id: "jargon-taboo", colour: "jacaranda", art: <div className={p.card}><strong>API</strong><span><Icon name="x" size={15} />software</span><span><Icon name="x" size={15} />connect</span></div> },
  { id: "three-listeners", colour: "gum", art: <div className={p.trio}><Animal name="quokka" size={58} /><Animal name="koala" size={58} mood="happy" /><Animal name="dingo" size={58} mood="thinking" /></div> },
  { id: "pitch-spinner", colour: "reef", art: <div className={p.slots}><span><Animal name="emu" size={42} /></span><span>Your price</span><span>No jargon</span></div> },
  { id: "brain-lock", colour: "bottlebrush", art: <p className={p.fade}>We help <i>small</i> <i>clinics</i> answer <i>every</i> call.</p> },
  { id: "story-retell", colour: "wattle", art: <div className={p.story}><Icon name="headphones" size={40} /><span>&ldquo;It was Monday, and the phone would not stop.&rdquo;</span></div> },
];
export function Posters() {
  return (
    <ul className={p.wall}>
      {POSTERS.map(({ id, colour, art }) => { const g = gameById(id)!; return (
        <li key={id}><Link href={`/play/${id}`} className={p.poster} style={tone(colour)}><span className={p.art} aria-hidden>{art}</span><strong>{g.title}</strong><span className={p.line}>{g.blurb}</span></Link></li>
      ); })}
    </ul>
  );
}

const DOORS: { href: string; name: string; line: string; animal: AnimalName; colour: Colour }[] = [
  { href: "/clients", name: "Client room", line: "Twelve practice clients, easy to tough", animal: "cockatoo", colour: "bottlebrush" },
  { href: "/my-story", name: "My story", line: "Your facts, turned into your scripts", animal: "kookaburra", colour: "lagoon" },
  { href: "/exam", name: "Business speaking test", line: "Five parts, one honest score", animal: "kangaroo", colour: "wattle" },
  { href: "/accent", name: "Accent lab", line: "Sounds, stress and Aussie rhythm", animal: "lyrebird", colour: "reef" },
];
export function Doors() {
  return <ul className={p.doors}>{DOORS.map((d) => <li key={d.href}><Link href={d.href} className={p.door} style={tone(d.colour)}><span className={p.leaf} aria-hidden><span className={p.porthole}><Animal name={d.animal} mood="happy" size={92} /></span><span className={p.knob} /></span><strong>{d.name}</strong><span className={p.line}>{d.line}</span></Link></li>)}</ul>;
}
