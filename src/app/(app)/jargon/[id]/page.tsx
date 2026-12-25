import type { Metadata } from "next";
import Link from "next/link";
import { CoachSays } from "@/components/art/CoachSays";
import { Pager } from "@/components/library/Pager";
import c from "@/components/library/common.module.css";
import { termNames } from "@/components/library/entries";
import { areaOf, AREAS } from "@/components/library/jargon";
import s from "@/components/library/jargon.module.css";
import { Hindi, LinkButton, SaveButton, SayButton } from "@/components/ui";
import { Icon } from "@/components/ui/icons";
import type { JargonEntry } from "@/content/schema";
import data from "@/content/generated/jargon.json";

const areas = AREAS.map((a) => a.id);
const all = [...(data as JargonEntry[])].sort((a, b) => areas.indexOf(a.category) - areas.indexOf(b.category));

export const dynamicParams = false;
export const generateStaticParams = () => all.map((j) => ({ id: j.id }));
type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params, j = all.find((x) => x.id === id);
  return j ? { title: `${j.term} in plain words`, description: j.plain } : {};
}
/** Terms that name each other first, then neighbours of similar difficulty from the same area. */
function related(j: JargonEntry): JargonEntry[] {
  const text = `${j.plain} ${j.analogy} ${j.clientLine} ${j.confusing}`.toLowerCase(), name = termNames(j.term)[0]!.toLowerCase();
  const score = (x: JargonEntry) => (termNames(x.term).some((t) => new RegExp(`\\b${t.toLowerCase().replace(/[^\w\s-]/g, ".")}\\b`).test(text)) ? 4 : 0) + (`${x.plain} ${x.clientLine} ${x.confusing}`.toLowerCase().includes(name) ? 3 : 0) + (x.category === j.category ? 2 : 0) - Math.abs(x.level - j.level) * 0.4;
  return all.filter((x) => x.id !== j.id).sort((a, b) => score(b) - score(a)).slice(0, 4);
}

export default async function TermPage({ params }: Props) {
  const { id } = await params, j = all.find((x) => x.id === id)!, [short, long] = termNames(j.term);
  const group = all.filter((x) => x.category === j.category), i = group.indexOf(j), prev = group[i - 1], next = group[i + 1];
  const explain = <LinkButton href={`/play/jargon-taboo?id=${j.id}`} icon="mic">Explain it yourself</LinkButton>;
  return (
    <article className={c.page}>
      <div className={c.top}>
        <header className={s.head}>
          <Link href={`/jargon${j.category === "ai" ? "" : `?area=${j.category}`}`} className={c.backLink}><Icon name="back" size={18} />{areaOf(j.category).title}</Link>
          <h1 className={s.word} data-long={short!.length > 12 || undefined}>{short}</h1>
          {long && <p className={s.long}>Short for {long}</p>}
          <div className={s.tools}><SayButton text={j.term.replace(/[()]/g, ",")} slow size={26} /><SaveButton id={j.id} what={j.term} /></div>
          <p className={s.plain}>{j.plain}</p>
          <p className={s.hindi}><Hindi>{j.hindi}</Hindi></p>
          <div className={c.wide}>{explain}</div>
        </header>
        <CoachSays coach="wombat" mood="happy" size={96}><p className={s.like}><strong>Think of it like this</strong>{j.analogy}</p></CoachSays>
      </div>
      <div className={c.twoCol}>
        <section className={c.section}>
          <h2>When a client asks</h2>
          <div className={s.talk}>
            <figure><figcaption>This confuses them</figcaption><p className={s.them}>{j.confusing}</p></figure>
            <figure className={s.you}><figcaption>Say this</figcaption><div className={s.say}><p>{j.clientLine}</p><SayButton text={j.clientLine} slow size={22} /></div></figure>
          </div>
        </section>
        <div className={c.col}>
          <section className={c.section}>
            <h2>Explain it without these words</h2>
            <ul className={s.banned}>{j.taboo.map((t) => <li key={t}><Icon name="x" size={18} />{t}</li>)}</ul>
            <p className="muted">They are the easy way out. Without them, you have to say what it really does.</p>
          </section>
          <section className={c.section}>
            <h2>Close to this</h2>
            <ul className={s.related}>{related(j).map((x) => <li key={x.id}><Link href={`/jargon/${x.id}`}><strong>{termNames(x.term)[0]}</strong><p>{x.plain}</p></Link></li>)}</ul>
          </section>
        </div>
      </div>
      <div className={c.dock}>{explain}</div>
      <Pager what="term" prev={prev && { href: `/jargon/${prev.id}`, title: termNames(prev.term)[0]! }} next={next && { href: `/jargon/${next.id}`, title: termNames(next.term)[0]! }} />
    </article>
  );
}
