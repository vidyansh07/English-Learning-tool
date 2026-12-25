import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { levelName, readMinutes } from "@/components/games/memory/stories";
import { Icon, LinkButton, PageHead } from "@/components/ui";
import data from "@/content/generated/stories.json";
import type { Story } from "@/content/schema";
import { STAGE_LABEL } from "@/engine/makers";
import { Reader } from "../Reader";
import s from "../stories.module.css";

const stories = data as Story[];
export const dynamicParams = false;
export const generateStaticParams = () => stories.map(({ id }) => ({ id }));
type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: stories.find((x) => x.id === id)?.title ?? "Story" };
}

export default async function Page({ params }: Props) {
  const { id } = await params, i = stories.findIndex((x) => x.id === id), story = stories[i];
  if (!story) notFound();
  const prev = stories[(i - 1 + stories.length) % stories.length]!, next = stories[(i + 1) % stories.length]!;
  return (
    <div className={s.page}>
      <PageHead title={story.title} back={{ href: "/stories", label: "Stories" }}>{levelName(story.level)} English. Good for {STAGE_LABEL[story.stage]}. About {readMinutes(story)} {readMinutes(story) === 1 ? "minute" : "minutes"} aloud.</PageHead>
      <article className={s.reader}><Reader story={{ paragraphs: story.paragraphs, vocab: story.vocab }} /></article>
      <div className={`stack ${s.aside}`}>
        <section className={s.play}>
          <h2>Now make it yours</h2>
          <p className="muted">Three questions, then you tell the story aloud. These points are ticked as you speak:</p>
          <ol className={s.points}>{story.keyPoints.map((k) => <li key={k.label}>{k.label}</li>)}</ol>
          <LinkButton href={`/play/story-retell?id=${story.id}`} size="big" wide icon="mic">Play this story</LinkButton>
        </section>
        <section className={s.takeaway}><h2>What it teaches</h2><p>{story.takeaway}</p></section>
        <section><h2>Words to keep</h2><dl className={s.words}>{story.vocab.map((v) => <div key={v.word}><dt>{v.word}</dt><dd>{v.meaning}</dd></div>)}</dl></section>
      </div>
      <nav className={s.nav} aria-label="More stories">
        <Link href={`/stories/${prev.id}`} className="row"><Icon name="back" />{prev.title}</Link>
        <Link href={`/stories/${next.id}`} className="row" style={{ textAlign: "right" }}>{next.title}<Icon name="arrow" /></Link>
      </nav>
    </div>
  );
}
