"use client";
/** The page before the questions: the rule, or for word topics a small set of examples to copy. */
import type { ReactNode } from "react";
import { CoachSays } from "@/components/art/CoachSays";
import { Card, Hindi, Icon, SayButton } from "@/components/ui";
import type { Library } from "@/content/load";
import type { GrammarRule, Stage } from "@/content/schema";
import { STAGE_LABEL, type Maker } from "@/engine/makers";
import { coachFor } from "@/engine/coaches";
import { tidy } from "@/components/exercise/FeedbackPanel";
import s from "./fix.module.css";

/** Rules for a grammar tag: the rule itself, or the first ones of its group. */
export function rulesFor(tag: string, rules: GrammarRule[]): GrammarRule[] {
  const one = rules.find((r) => r.id === tag);
  if (one) return [one];
  const group = tag.replace(/^g-/, "").replace(/^articles-passage$/, "articles");
  return rules.filter((r) => r.group === group).slice(0, 3);
}
const Wrong = ({ children }: { children: ReactNode }) => <p className={s.wrong}><Icon name="x" size={20} /><span className="sr">Not: </span><span>{children}</span></p>;
const Right = ({ children, say }: { children: ReactNode; say?: string }) => <div className={s.right}><Icon name="check" size={20} /><span className="grow">{children}</span>{say && <SayButton text={say} label="Hear it" />}</div>;

function OneRule({ rule }: { rule: GrammarRule }) {
  return (
    <>
      <Card className={s.pairs}>{rule.wrongRight.slice(0, 2).map((x) => <div key={x.wrong} className={s.pair}><Wrong>{x.wrong}</Wrong><Right say={x.right}>{x.right}</Right></div>)}</Card>
      <div className={s.trick}><Icon name="bulb" size={26} /><p><strong>Remember it like this</strong><br />{rule.memoryTrick}</p></div>
      <details className={s.why}><summary>Why Hindi speakers slip here</summary><p>{rule.hindiSpeakers}</p></details>
    </>
  );
}

function wordsFor(tag: string, lib: Library): { head: string; line: string; body: ReactNode } | null {
  const [kind, rest = ""] = tag.split(/:(.*)/);
  if (tag === "tired:very" && lib.upgrades?.length) return { head: "One strong word beats \"very\"", line: "Drop \"very\" and take a word that already holds it.", body: <Swaps list={lib.upgrades.slice(0, 5).map((u) => [u.weak, u.strong])} /> };
  if (kind === "tired") {
    const list = (lib.words ?? []).filter((w) => w.replaces.includes(rest)).sort((a, b) => a.level - b.level).slice(0, 5);
    if (list.length) return { head: `Give "${rest}" a rest`, line: "Ask yourself: what kind exactly? Then one of these will fit.", body: <Card className={s.words}>{list.map((w) => <div key={w.id} className={s.word}><div className="between"><span><strong>{w.word}</strong> <Hindi>{w.hindi}</Hindi></span><SayButton text={w.word} /></div><p className="muted">{w.meaning}</p></div>)}</Card> };
  }
  if (kind === "jargon") {
    const list = (lib.jargon ?? []).filter((j) => j.category === rest).sort((a, b) => a.level - b.level).slice(0, 3);
    if (list.length) return { head: "Say what it does, not what it is called", line: "Two steps: one plain sentence, then one comparison from daily life.", body: <Card className={s.words}>{list.map((j) => <div key={j.id} className={s.word}><strong>{j.term}</strong><p>{j.plain}</p><p className="muted">{j.analogy}</p></div>)}</Card> };
  }
  if (kind === "stage") {
    const list = (lib.phrases ?? []).filter((p) => p.stage === rest).slice(0, 3);
    if (list.length) return { head: `Lines for ${STAGE_LABEL[rest as Stage]}`, line: "Say each one aloud once. Then I test you.", body: <Card className={s.pairs}>{list.map((p) => <div key={p.id} className={s.pair}><Wrong>{p.insteadOf}</Wrong><Right say={p.text}>{p.text}</Right></div>)}</Card> };
  }
  if (kind === "num") return { head: "Think in thousands and millions", line: "Australian clients do not count in lakh and crore.", body: <Swaps list={[["1 lakh", "100 thousand"], ["10 lakh", "1 million"], ["1 crore", "10 million"], ["fifteen (15)", "strong beat at the end: fif-TEEN"], ["fifty (50)", "strong beat at the start: FIF-ty"]]} /> };
  const pair = lib.pairs?.find((p) => p.id === tag);
  if (pair) return { head: `${pair.a} or ${pair.b}?`, line: pair.difference, body: <Card className={s.pairs}>{pair.gaps.slice(0, 2).map((g) => <div key={g.text} className={s.pair}><Right say={g.text.replace("___", g.answer)}>{g.text.split("___")[0]}<strong>{g.answer}</strong>{g.text.split("___")[1]}</Right><p className="muted">{g.why}</p></div>)}</Card> };
  if (tag === "confusing-pairs" && lib.pairs?.length) return { head: "Close, but not the same", line: "Some words look like twins and mean different things.", body: <Card className={s.words}>{lib.pairs.slice(0, 4).map((p) => <div key={p.id} className={s.word}><strong>{p.a} or {p.b}</strong><p className="muted">{p.difference}</p></div>)}</Card> };
  const sound = lib.sounds?.find((x) => x.id === tag) ?? (tag.startsWith("accent-") ? lib.sounds?.find((x) => x.group === tag.slice(7)) : undefined);
  if (sound) return { head: sound.title, line: sound.why, body: <Card className={s.words}><h3>What your mouth does</h3>{sound.mouth.map((m) => <p key={m}>{m}</p>)}{sound.sentences[0] && <div className="between"><p><strong>{sound.sentences[0]}</strong></p><SayButton text={sound.sentences[0]} slow /></div>}</Card> };
  if (tag === "word-stress") return { head: "Every word has one strong beat", line: "Make it longer, louder and a little higher. Let the other parts go soft.", body: <Swaps list={(lib.stress ?? []).slice(0, 5).map((w) => [w.word, w.syllables.map((x, i) => (i === w.stress ? x.toUpperCase() : x)).join("-")])} /> };
  if (tag === "trend" && lib.trends?.length) return { head: "Everybody uses these words", line: "So nobody notices them. Say the real thing instead.", body: <Swaps list={lib.trends.slice(0, 5).map((t) => [t.word, t.fresher[0]!])} /> };
  if (tag === "aussie" && lib.aussie?.length) return { head: "What Australians really mean", line: "You do not have to say these. You only have to understand them.", body: <Swaps list={lib.aussie.slice(0, 5).map((a) => [a.phrase, a.meaning])} /> };
  return null;
}
const Swaps = ({ list }: { list: [string, string][] | string[][] }) => <Card><dl className={s.swaps}>{list.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl></Card>;

export function FixCard({ tag, lib, makers }: { tag: string; lib: Library; makers: Maker[] }) {
  const maker = makers.find((m) => m.tags.includes(tag)), coach = coachFor(maker?.skill ?? "money").id;
  if (tag.startsWith("g-")) {
    const rules = rulesFor(tag, lib.grammar ?? []);
    if (rules.length === 1) return <div className={s.page}><CoachSays coach={coach} size={84}><h2>{rules[0]!.title}</h2><p className={s.rule}>{tidy(rules[0]!.rule)}</p></CoachSays><OneRule rule={rules[0]!} /></div>;
    if (rules.length) return <div className={s.page}><CoachSays coach={coach} size={84}><h2>Read these once</h2><p className="muted" style={{ marginTop: 4 }}>{rules.length} rules explain most mistakes here.</p></CoachSays><Card className={s.words}>{rules.map((r) => <div key={r.id} className={s.word}><h3>{r.title}</h3><p>{tidy(r.rule)}</p><Right say={r.right[0]}>{r.right[0]}</Right></div>)}</Card></div>;
  }
  const w = wordsFor(tag, lib);
  return <div className={s.page}><CoachSays coach={coach} size={84}><h2>{w?.head ?? `Let's work on ${maker?.tagLabel ?? "numbers"}`}</h2><p className={s.rule}>{w ? tidy(w.line) : "A few short questions on only this point. Read the reason after each one: that is where you learn."}</p></CoachSays>{w?.body}</div>;
}
