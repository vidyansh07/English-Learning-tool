import type { Metadata } from "next";
import Link from "next/link";
import { ArticleChecker } from "@/components/library/ArticleChecker";
import { Example } from "@/components/library/Example";
import { FixPair } from "@/components/library/FixPair";
import { Pager } from "@/components/library/Pager";
import { TryRule } from "@/components/library/RuleScore";
import c from "@/components/library/common.module.css";
import { GROUPS, groupOf, keepTogether } from "@/components/library/grammar-groups";
import s from "@/components/library/grammar.module.css";
import { SaveButton } from "@/components/ui";
import { Icon } from "@/components/ui/icons";
import type { GrammarRule } from "@/content/schema";
import data from "@/content/generated/grammar.json";

const order = GROUPS.map((g) => g.id);
const rules = [...(data as GrammarRule[])].sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group));

export const dynamicParams = false;
export const generateStaticParams = () => rules.map((r) => ({ id: r.id }));
type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params, r = rules.find((x) => x.id === id);
  return r ? { title: r.title, description: r.rule } : {};
}

export default async function RulePage({ params }: Props) {
  const { id } = await params, i = rules.findIndex((x) => x.id === id), r = rules[i]!, prev = rules[i - 1], next = rules[i + 1];
  return (
    <article className={c.page}>
      <div className={c.twoCol}>
        <div className={c.col}>
          <header className={s.head}>
            <Link href="/grammar" className={c.backLink}><Icon name="back" size={18} />{groupOf(r.group).title}</Link>
            <div className={s.titleRow}><h1>{keepTogether(r.title)}</h1><SaveButton id={r.id} what="this rule" /></div>
            <p className={s.big}>{r.rule}</p>
          </header>
          <aside className={s.note}><h2>Remember it like this</h2><p>{r.memoryTrick}</p></aside>
          <section className={c.section}>
            <h2>Spot the change</h2>
            <div className={s.fixes}>{r.wrongRight.map((x) => <FixPair key={x.wrong} {...x} />)}</div>
          </section>
          <TryRule rule={r} />
        </div>
        <div className={c.col}>
          <section className={`${c.section} ${s.why}`}><h2>Why Hindi speakers slip here</h2><p>{r.hindiSpeakers}</p></section>
          <section className={c.section}><h2>Sounds right</h2><div className={c.ruled}>{r.right.map((x) => <Example key={x} text={x} />)}</div></section>
          {r.group === "articles" && <ArticleChecker />}
        </div>
      </div>
      <Pager what="rule" prev={prev && { href: `/grammar/${prev.id}`, title: keepTogether(prev.title) }} next={next && { href: `/grammar/${next.id}`, title: keepTogether(next.title) }} />
    </article>
  );
}
