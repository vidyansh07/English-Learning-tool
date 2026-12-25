import type { Metadata } from "next";
import Link from "next/link";
import { BlueprintButtons, BlueprintPage } from "@/components/library/BlueprintPage";
import { Filled } from "@/components/library/Filled";
import { Pager } from "@/components/library/Pager";
import { ScriptReader } from "@/components/library/ScriptReader";
import s from "@/components/library/blueprints.module.css";
import c from "@/components/library/common.module.css";
import { CHANNEL, DOMAIN, JOURNEY, journeyOf, timeText } from "@/components/library/journey";
import { Icon } from "@/components/ui/icons";
import type { Blueprint } from "@/content/schema";
import data from "@/content/generated/blueprints.json";

const order = JOURNEY.map((j) => j.id);
const all = [...(data as Blueprint[])].sort((a, b) => order.indexOf(a.stage) - order.indexOf(b.stage) || a.level - b.level);

export const dynamicParams = false;
export const generateStaticParams = () => all.map((b) => ({ id: b.id }));
type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params, b = all.find((x) => x.id === id);
  return b ? { title: b.title, description: b.goal } : {};
}

export default async function OneBlueprintPage({ params }: Props) {
  const { id } = await params, b = all.find((x) => x.id === id)!, stage = all.filter((x) => x.stage === b.stage), i = stage.indexOf(b), prev = stage[i - 1], next = stage[i + 1];
  return (
    <BlueprintPage blueprint={b}>
      <article className={c.page}>
        <header className={s.head}>
          <Link href={`/blueprints${b.stage === "intro" ? "" : `?stage=${b.stage}`}`} className={c.backLink}><Icon name="back" size={18} />{journeyOf(b.stage).title}</Link>
          <h1>{b.title}</h1>
          <p className={s.lead}><Filled text={b.goal} /></p>
          <p className={s.when}>Use it when: <Filled text={b.when} /></p>
          <p className={c.facts}><span><Icon name={CHANNEL[b.channel].icon} size={18} />{CHANNEL[b.channel].label}</span><span><Icon name="clock" size={18} />{timeText(b.seconds)}</span><span><Icon name="layers" size={18} />{DOMAIN[b.domain]}</span></p>
          <div className={c.wide}><BlueprintButtons /></div>
        </header>
        <div className={c.twoCol}>
          <div className={c.col}>
            <ScriptReader blueprint={b} />
            <section className={c.section}>
              <h2>Say it stronger</h2>
              <div className={`${s.swaps}`}>{b.swaps.map((x) => <Filled key={x.weak} swap={x} />)}</div>
            </section>
          </div>
          <div className={c.col}>
            <section className={c.section}>
              <h2>The plan</h2>
              <ol className={s.steps}>{b.steps.map((x) => <li key={x.label}><h3>{x.label}</h3><p className="muted"><Filled text={x.purpose} /></p><p className={s.starter}>&ldquo;<Filled text={x.starter} />&rdquo;</p></li>)}</ol>
            </section>
            <section className={c.section}>
              <h2>Points to cover</h2>
              <ul className={`${s.bullets} ${s.ok}`}>{b.keyPoints.map((k) => <li key={k.label}><Icon name="check" size={24} />{k.label}</li>)}</ul>
            </section>
            <section className={c.section}>
              <h2>Easy to get wrong</h2>
              <ul className={`${s.bullets} ${s.avoid}`}>{b.mistakes.map((m) => <li key={m}><Icon name="x" size={24} /><span><Filled text={m} /></span></li>)}</ul>
            </section>
          </div>
        </div>
        <div className={c.dock}><BlueprintButtons /></div>
        <Pager what="blueprint" prev={prev && { href: `/blueprints/${prev.id}`, title: prev.title }} next={next && { href: `/blueprints/${next.id}`, title: next.title }} />
      </article>
    </BlueprintPage>
  );
}
