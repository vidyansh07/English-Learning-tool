import Link from "next/link";
import { CoachSays } from "@/components/art/CoachSays";
import { Icon, LinkButton, Notice, PageHead } from "@/components/ui";
import type { SoundLesson } from "@/content/schema";
import { LessonArt } from "./LessonArt";
import { PairTrainer } from "./PairTrainer";
import { Shadow } from "./Shadow";
import { SoundProgress } from "./SoundProgress";
import { WordTaps } from "./WordTaps";
import { hasArt } from "./lesson-art";
import { figuresFor } from "./Mouth";
import { sectionOf, tint, type SoundCard } from "./sounds";
import s from "./sound-page.module.css";

export function SoundPage({ lesson, previous, next }: { lesson: SoundLesson; previous?: SoundCard; next?: SoundCard }) {
  const section = sectionOf(lesson.group), melody = lesson.group === "intonation", pieces = lesson.words.filter((w) => w.includes(" ")).length > lesson.words.length / 2, aboutMouth = lesson.group === "consonant" || lesson.group === "vowel", art = hasArt(lesson.id, figuresFor(lesson.id).length > 0);
  return (
    <div className="stack-l">
      <div>
        <PageHead title={lesson.title} back={{ href: "/accent", label: "Accent lab" }} />
        <div className="row-wrap" style={{ marginTop: -10 }}>
          <span className={s.symbol} style={tint(section.colour)}><span className="sr">Symbol: </span>{lesson.symbol ?? section.title}</span>
          <SoundProgress id={lesson.id} />
        </div>
      </div>
      <CoachSays coach="lyra" size={72}><p className={s.why}>{lesson.why}</p></CoachSays>

      <section className={art ? s.how : undefined} aria-labelledby="how">
        {art && <div className={s.art}><LessonArt id={lesson.id} /></div>}
        <div className="stack">
          <h2 id="how">{aboutMouth ? "Move your mouth like this" : "How to do it"}</h2>
          <ol className={s.steps}>{lesson.mouth.map((m, i) => <li key={m}><span className={s.n} aria-hidden="true">{i + 1}</span><span>{m}</span></li>)}</ol>
          {lesson.aussieNote && <Notice colour="gum" icon="headphones"><strong>In Australia.</strong> <span style={{ fontWeight: 400 }}>{lesson.aussieNote}</span></Notice>}
        </div>
      </section>

      <section className="stack" aria-labelledby="words"><h2 id="words">{pieces ? "Short lines to try" : "Words you will use at work"}</h2><WordTaps words={lesson.words} /></section>
      {melody && <Link href="/accent/melody" className={s.melody}><svg viewBox="0 0 120 50" aria-hidden="true"><path d="M6 32 C 26 8 38 8 52 24 S 84 44 114 8" /></svg><span><strong>See your own melody</strong><br />Record a line and watch where your voice goes.</span><Icon name="chevron" /></Link>}
      {lesson.pairs.length > 0 && <PairTrainer lesson={lesson} />}
      <Shadow lesson={lesson} />

      <section className={s.after} aria-labelledby="after">
        <h2 id="after">Keep it alive</h2>
        <p className="muted">Mix this sound into a short game tomorrow. That is when it starts to stick.</p>
        <div className="row-wrap">{lesson.pairs.length > 0 && <LinkButton href={`/play/ear-test?tag=${lesson.id}`} colour="reef" icon="headphones">Ear Test</LinkButton>}<LinkButton href={`/play/echo?tag=${lesson.id}`} colour="quiet" icon="mic">Echo</LinkButton></div>
      </section>
      <nav className={s.nav} aria-label="More sounds">
        {previous ? <Link href={`/accent/${previous.id}`}><Icon name="back" /><span><span className="muted small">Before</span><br />{previous.title}</span></Link> : <span />}
        {next && <Link href={`/accent/${next.id}`} className={s.next}><span><span className="muted small">Next</span><br />{next.title}</span><Icon name="arrow" /></Link>}
      </nav>
    </div>
  );
}
