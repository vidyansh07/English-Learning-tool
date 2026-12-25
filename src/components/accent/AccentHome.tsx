"use client";
import Link from "next/link";
import { useMemo } from "react";
import { CoachSays } from "@/components/art/CoachSays";
import { Icon, LinkButton, PageHead, Skeleton } from "@/components/ui";
import { BeatDots } from "./Beats";
import { figuresFor } from "./Mouth";
import { useSoundStats } from "./SoundProgress";
import { fillOf, FIRST_FOR_HINDI, inSection, LEVEL_TEXT, levelOf, nextSound, SECTIONS, sectionOf, tint, type SoundCard } from "./sounds";
import type { TagStat } from "@/engine/stuck";
import s from "./accent-home.module.css";

/** Why each early sound pays off, in one line. Lessons hold the full story. */
const WHY: Record<string, string> = {
  "a-v-and-w": "Hindi has one letter for both. English hears two.",
  "a-th-in-think": "So “three” stops sounding like “tree”.",
  "a-t-and-d-forward": "One small tongue move, used in nearly every word.",
  "a-ship-or-sheep": "Short or long changes “fill” to “feel”.",
  "a-word-stress-basics": "The strong beat matters more than a perfect sound.",
  "a-th-in-this": "“They” and “day” should be two words.",
  "a-pot-or-port": "Hold the vowel, drop the r.",
};

export function AccentHome({ cards }: { cards: SoundCard[] }) {
  const stats = useSoundStats(), by = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);
  const now = stats && nextSound(cards, stats), first = FIRST_FOR_HINDI.slice(0, 6).map((id) => by.get(id)).filter((c) => c !== undefined);
  const clear = stats ? cards.filter((c) => levelOf(stats.get(c.id)) === "clear").length : 0;
  return (
    <div className="stack-l">
      <div>
        <PageHead title="Accent lab" />
        <CoachSays coach="lyra" mood="happy" size={92}>
          <p className={s.say}>Keep your accent. It is yours, and Australia is full of accents.</p>
          <p className="muted" style={{ marginTop: 6 }}>Here we train only what makes a client say “Sorry, what was that?”: a few sounds, the strong beat, and where your voice goes at the end.</p>
        </CoachSays>
      </div>

      {now ? <NextUp card={now} stat={stats.get(now.id)} /> : <Skeleton h={210} />}

      <section className="stack" aria-labelledby="first">
        <div className="stack-s"><h2 id="first">Best first steps from Hindi</h2><p className="muted">In this order. Each one clears up many words at once.</p></div>
        <ol className={s.first}>{first.map((c, i) => <li key={c.id}><Link href={`/accent/${c.id}`} className={s.step}><Glyph card={c} small /><span className="grow"><strong>{c.title}</strong><span className="muted">{WHY[c.id]}</span></span><Status stat={stats?.get(c.id)} ready={Boolean(stats)} n={i + 1} /></Link></li>)}</ol>
      </section>

      <section className={s.tools} aria-label="Accent tools">
        <Link href="/accent/melody" className={`${s.tool} ${s.wide}`} style={tint("reef")}>
          <span className="grow"><strong>See your melody</strong><span>Record a line. Watch where your voice goes up and down.</span></span>
          <svg viewBox="0 0 150 64" aria-hidden="true" className={s.tune}><path d="M8 42 C 26 42 28 18 46 20 S 68 46 84 40 S 110 8 142 12" /><circle cx="142" cy="12" r="7" /></svg>
        </Link>
        <Link href="/accent/stress" className={s.tool} style={tint("wattle")}>
          <span className={s.dots}><BeatDots pattern="oOo" /><BeatDots pattern="Ooo" /></span>
          <span><strong>Strong beats</strong><span>150 work words, drawn as rhythm.</span></span>
        </Link>
        <Link href="/accent/aussie" className={s.tool} style={tint("gum")}>
          <span className={s.gday} aria-hidden="true">No worries</span>
          <span><strong>Aussie phrases</strong><span>What they mean, and which are safe with clients.</span></span>
        </Link>
      </section>

      <section className="stack-l" aria-labelledby="all">
        <div className="between"><h2 id="all">All {cards.length} lessons</h2>{stats && clear > 0 && <span className="muted">{clear} clear so far</span>}</div>
        {SECTIONS.map((x) => {
          const list = inSection(x, cards), tiles = x.id === "consonants" || x.id === "vowels";
          return (
            <div key={x.id} id={x.id} className="stack" style={tint(x.colour)}>
              <div><h3>{x.title}</h3><p className="muted">{x.line}</p></div>
              {tiles
                ? <ul className={s.tiles}>{list.map((c) => <li key={c.id}><Link href={`/accent/${c.id}`} className={s.tile} aria-label={`${c.title}. ${stats ? LEVEL_TEXT[levelOf(stats.get(c.id))] : ""}`}><span className={s.big}>{c.short}</span><span className={s.eg}>{c.words.slice(0, 2).join(", ")}</span><Fill stat={stats?.get(c.id)} /></Link></li>)}</ul>
                : <ul className={s.rows}>{list.map((c) => <li key={c.id}><Link href={`/accent/${c.id}`} className={s.row}><span className="grow">{c.title}</span><Status stat={stats?.get(c.id)} ready={Boolean(stats)} /></Link></li>)}</ul>}
            </div>
          );
        })}
      </section>

      <section className={s.games} aria-labelledby="games">
        <h2 id="games">Mix the sounds in a game</h2>
        <div className="row-wrap"><LinkButton href="/play/ear-test" colour="reef" icon="headphones">Ear Test</LinkButton><LinkButton href="/play/echo" icon="mic">Echo</LinkButton><LinkButton href="/play/dictation-dash" colour="quiet" icon="pen">Dictation Dash</LinkButton></div>
      </section>
    </div>
  );
}

function Glyph({ card, small }: { card: SoundCard; small?: boolean }) {
  const section = sectionOf(card.group);
  return <span className={`${s.glyph} ${small ? s.small : ""}`} style={tint(section.colour)} aria-hidden="true">{section.id === "beat" ? <BeatDots pattern="oOo" /> : card.short}</span>;
}
function NextUp({ card, stat }: { card: SoundCard; stat?: TagStat }) {
  const level = levelOf(stat), again = level !== "new", art = figuresFor(card.id);
  return (
    <section className={s.next} aria-labelledby="next">
      <div className={s.mouths} aria-hidden="true" style={art.length ? undefined : { background: "var(--tint)", ...tint(sectionOf(card.group).colour) }}>{art.length ? art.map((f) => <span key={f.text}>{f.art}</span>) : <Glyph card={card} />}</div>
      <div className={s.nextText}>
        <h2 id="next">{again ? `Go back to: ${card.title}` : card.title}</h2>
        <p>{again && stat ? `${stat.right} of your last ${stat.seen} answers were right. One more round moves it.` : WHY[card.id] ?? `Try it with ${card.words.join(", ")}.`}</p>
        <LinkButton href={`/accent/${card.id}`} colour="wattle" size="big" iconEnd="arrow">{again ? "Train it again" : "Start this sound"}</LinkButton>
      </div>
    </section>
  );
}
function Status({ stat, ready, n }: { stat?: TagStat; ready: boolean; n?: number }) {
  const level = levelOf(stat);
  if (!ready || level === "new") return <span className={s.number} aria-hidden="true">{n ?? <Icon name="chevron" size={20} />}</span>;
  return <span className={`${s.status} ${s[level]}`}>{level === "clear" && <Icon name="check" size={16} />}{LEVEL_TEXT[level]}</span>;
}
/** Ten small parts: right answers out of your last ten. */
const Fill = ({ stat }: { stat?: TagStat }) => <span className={s.fill} aria-hidden="true"><span style={{ width: `${fillOf(stat) * 100}%` }} /></span>;
