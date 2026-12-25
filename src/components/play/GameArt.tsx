/** A small piece of each game, so a tile shows what you will do before you read a word. Decoration only. */
import type { ReactNode } from "react";
import { Animal } from "@/components/art/Animal";
import { Icon } from "@/components/ui";
import s from "./art.module.css";

const Tick = () => <Icon name="check" size={15} />;
const Pill = ({ children, on }: { children: ReactNode; on?: boolean }) => <span className={`${s.pill} ${on ? s.on : ""}`}>{on && <Tick />}{children}</span>;
const Tiles = ({ word, marks }: { word: string; marks: string }) => <span className={s.tiles}>{[...word].map((c, i) => <span key={i} data-m={marks[i]}>{c}</span>)}</span>;
const Wave = ({ h, dim }: { h: number[]; dim?: boolean }) => <span className={`${s.wave} ${dim ? s.dim : ""}`}>{h.map((x, i) => <i key={i} style={{ height: x }} />)}</span>;

const ART: Record<string, ReactNode> = {
  "quick-quiz": <span className={s.opts}><i /><i className={s.good}><Tick /></i><i /></span>,
  "speed-round": <span className={s.clock}><b>8</b></span>,
  survival: <span className={s.hearts}><Icon name="heart" size={34} /><Icon name="heart" size={34} /><Icon name="heart" size={34} /></span>,
  "memory-flip": <span className={s.cards}><b>clear</b><b>?</b></span>,
  "swipe-sort": <span className={s.swipe}><span>a</span><b>hour</b><span>an</span></span>,
  "word-burrow": <Tiles word="MONEY" marks="gyxgx" />,
  "match-up": <span className={s.join}><Pill>quick</Pill><i /><Pill>swift</Pill></span>,
  opposites: <span className={s.seesaw}><span><b>cheap</b><b>pricey</b></span><i /></span>,
  "synonym-hunt": <span className={s.cloud}><Pill on>firm</Pill><Pill>late</Pill><Pill on>solid</Pill></span>,
  "word-upgrade": <span className={s.swap}><del>very good</del><b>superb</b></span>,
  "strength-ladder": <span className={s.stairs}><i>fine</i><i>good</i><i>superb</i></span>,
  "word-rain": <span className={s.rain}><i>fast</i><i>rapid</i><i>blue</i></span>,
  "type-it": <span className={s.typing}>r<u>e l i a b</u><i /></span>,
  "tired-or-fresh": <span className={s.swap}><del>game-changer</del><b>useful</b></span>,
  "twins-apart": <span className={s.split}><b>revenue</b><b>profit</b></span>,
  "article-arena": <span className={s.four}><b>a</b><b className={s.good}>an</b><b>the</b><b>–</b></span>,
  "passage-doctor": <span className={s.letter}><i /><span>I sent <b>the</b> file</span><i /></span>,
  "spot-the-slip": <span className={s.line}><b className={s.bad}>an</b> useful tool</span>,
  "sentence-builder": <span className={s.blocks}><b>we</b><b>build</b><b>it</b></span>,
  "gap-fill": <span className={s.line}>call me <b className={s.hole}>on</b> Monday</span>,
  "tick-talk": <span className={s.cloud}><Pill on>reliable</Pill><Pill on>because</Pill><Pill>result</Pill></span>,
  "filler-free": <span className={s.ums}><del>um</del><del>uh</del><Icon name="mic" size={34} /></span>,
  "jargon-taboo": <span className={s.taboo}><b>API</b><span><Icon name="x" size={14} />software</span><span><Icon name="x" size={14} />connect</span></span>,
  "three-listeners": <span className={s.trio}><Animal name="quokka" size={50} /><Animal name="koala" size={50} mood="happy" /><Animal name="dingo" size={50} mood="thinking" /></span>,
  "pitch-spinner": <svg viewBox="0 0 80 80" width={78} height={78}><circle cx="40" cy="42" r="34" fill="var(--card)" /><path d="M40 42V8A34 34 0 0 1 69.400 25Z" fill="var(--wattle)" /><path d="M40 42L69.400 59A34 34 0 0 1 40 76Z" fill="var(--lagoon)" /><path d="M40 42L10.600 59A34 34 0 0 1 10.600 25Z" fill="var(--bottlebrush)" /><circle cx="40" cy="42" r="7" fill="var(--ink)" /><path d="M33 2H47L40 14Z" fill="var(--ink)" /></svg>,
  "brain-lock": <span className={s.fade}>We help <i>small</i> <i>clinics</i> answer <i>every</i> call</span>,
  "story-retell": <span className={s.quote}>&ldquo;It was Monday, and the phone rang.&rdquo;</span>,
  "ear-test": <span className={s.ear}><Wave h={[10, 24, 38, 20, 32, 12]} /><span className={s.split}><b>vest</b><b>west</b></span></span>,
  echo: <span className={s.ear}><Wave h={[12, 26, 42, 22, 36, 16, 28, 10]} /><Wave dim h={[10, 24, 38, 24, 32, 18, 24, 12]} /></span>,
  "stress-tap": <span className={s.beats}><i>de</i><b>LIV</b><i>er</i></span>,
  "dictation-dash": <span className={s.ear}><Icon name="headphones" size={40} /><span className={s.typing}>See you at<i /></span></span>,
  "aussie-decoder": <span className={s.swap}><b>flat out</b><span>very busy</span></span>,
  "number-talk": <span className={s.swap}><span>10 lakh</span><b>1 million</b></span>,
  "client-chat": <span className={s.chat}><b>Too expensive.</b><b>Compared to what?</b></span>,
  "role-play": <span className={s.talk}><Animal name="cockatoo" mood="thinking" size={64} /><span><i /><i /><i /></span></span>,
  "jargon-buster": <span className={s.swap}><del>leverage AI</del><b>use AI</b></span>,
  "pitch-puzzle": <span className={s.steps}><b>1</b><b>2</b><b>3</b></span>,
  "hook-or-snooze": <span className={s.chat}><b>Hi guys, so today</b><b>Stop losing calls</b></span>,
  "stronger-line": <span className={s.stairs}><i>I think it helps</i><i>It saves 6 hours</i></span>,
};
export const GameArt = ({ id }: { id: string }) => <span className={s.art} aria-hidden>{ART[id]}</span>;
