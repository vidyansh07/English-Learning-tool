import type { Metadata } from "next";
import Link from "next/link";
import { Example } from "@/components/library/Example";
import { Pager } from "@/components/library/Pager";
import { Stairs } from "@/components/library/Stairs";
import { PractiseWord, WordMemory } from "@/components/library/WordMemory";
import c from "@/components/library/common.module.css";
import s from "@/components/library/words.module.css";
import { Hindi, Notice, SaveButton, SayButton } from "@/components/ui";
import { Icon } from "@/components/ui/icons";
import type { WordEntry } from "@/content/schema";
import data from "@/content/generated/words.json";
import { capital } from "@/engine/text";

const words = data as WordEntry[];
const linkOf = Object.fromEntries(words.map((w) => [w.word, `/words/${w.id}`]));
const POS = { adjective: "Describing word", verb: "Doing word", noun: "Thing or idea", adverb: "Tells how", linker: "Linking word" };
const CONTEXT = { client: ["On a call", "chat"], social: ["In a post", "hash"], writing: ["In an email", "paper"], pitch: ["In a pitch", "mic"] } as const;

export const dynamicParams = false;
export const generateStaticParams = () => words.map((w) => ({ id: w.id }));
type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params, w = words.find((x) => x.id === id);
  return w ? { title: capital(w.word), description: `${capital(w.word)}: ${w.meaning}. Use it instead of ${w.replaces.join(" or ")}.` } : {};
}

export default async function WordPage({ params }: Props) {
  const { id } = await params, i = words.findIndex((x) => x.id === id), w = words[i]!;
  // Previous and next stay with the same tired word, because that is how people browse.
  const family = words.filter((x) => x.replaces[0] === w.replaces[0]), at = family.indexOf(w), ring = family.length > 1 ? family : words, here = family.length > 1 ? at : i;
  const prev = ring[here - 1], next = ring[here + 1];
  return (
    <article className={c.page}>
      <div className={c.top}>
      <header className={s.hero}>
        <Link href={`/words?instead=${encodeURIComponent(w.replaces[0]!)}`} className={c.backLink}><Icon name="back" size={18} />Words that beat &ldquo;{w.replaces[0]}&rdquo;</Link>
        <h1 className={s.word}>{w.word}</h1>
        <div className={s.tools}><SayButton text={w.word} slow size={26} /><SaveButton id={w.id} what={w.word} /><span className="muted" style={{ marginLeft: 6 }}>{POS[w.pos]}</span></div>
        <p className={s.meaning}>{capital(w.meaning)}</p>
        <p className={s.hindi}><Hindi>{w.hindi}</Hindi></p>
        <p className={s.instead}>Say it instead of {w.replaces.map((r, k) => <span key={r}>{k > 0 && (k === w.replaces.length - 1 ? " or " : ", ")}<Link href={`/words?instead=${encodeURIComponent(r)}`} className={c.strike}>{r}</Link></span>)}.</p>
        <div className={c.wide}><PractiseWord word={w} /></div>
      </header>
      {w.ladder && <section className={c.section}><h2>How strong is it?</h2><Stairs steps={w.ladder} current={w.word} links={linkOf} /></section>}
      </div>
      <div className={c.twoCol}>
        <div className={c.col}>
          <section className={c.section}>
            <h2>Hear it at work</h2>
            <div className={c.ruled}>{w.examples.map((e) => <div key={e.text}><p className={s.context}><Icon name={CONTEXT[e.context][1]} size={18} />{CONTEXT[e.context][0]}</p><Example text={e.text} /></div>)}</div>
          </section>
          <section className={c.section}>
            <h2>Close words, and how they differ</h2>
            <dl className={`${s.syn} ${c.ruled}`}>{w.synonyms.map((x) => <div key={x.word}><dt>{linkOf[x.word] ? <Link href={linkOf[x.word]!}>{x.word}</Link> : x.word}<SayButton text={x.word} size={19} /></dt><dd>{capital(x.nuance)}</dd></div>)}</dl>
          </section>
        </div>
        <div className={c.col}>
          {w.watchOut && <Notice icon="bulb">{w.watchOut}</Notice>}
          <section className={c.section}>
            <h2>Words it goes with</h2>
            <ul className={s.goes}>{w.collocations.map((x) => <li key={x}>{withBold(x, w.word)}</li>)}</ul>
          </section>
          <section className={c.section}>
            <h2>{w.antonyms.length > 1 ? "Opposites" : "Opposite"}</h2>
            <p className={s.anti}>{w.antonyms.map((x) => (linkOf[x] ? <Link key={x} href={linkOf[x]!}>{x}</Link> : <span key={x}>{x}</span>))}</p>
          </section>
          <WordMemory word={w} />
        </div>
      </div>
      <div className={c.dock}><PractiseWord word={w} /></div>
      <Pager what="word" prev={prev && { href: `/words/${prev.id}`, title: prev.word }} next={next && { href: `/words/${next.id}`, title: next.word }} />
    </article>
  );
}
function withBold(text: string, word: string) {
  const i = text.toLowerCase().indexOf(word.toLowerCase());
  return i < 0 ? text : <>{text.slice(0, i)}<b>{text.slice(i, i + word.length)}</b>{text.slice(i + word.length)}</>;
}
