import type { Metadata } from "next";
import { WordBrowser, type WordItem } from "@/components/library/WordBrowser";
import { WordTabs } from "@/components/library/WordTabs";
import c from "@/components/library/common.module.css";
import { PageHead } from "@/components/ui";
import type { WordEntry } from "@/content/schema";
import data from "@/content/generated/words.json";

export const metadata: Metadata = { title: "Stronger words", description: "Pick a tired word like good or nice and find a stronger one that fits." };
const words = data as WordEntry[];

export default function WordsPage() {
  const items: WordItem[] = words.map(({ id, word, pos, level, hindi, meaning, replaces, synonyms }) => ({ id, word, pos, level, hindi, meaning, replaces, near: synonyms.map((x) => x.word) })).sort((a, b) => a.level - b.level || a.word.localeCompare(b.word));
  return (
    <div className={c.shelf}>
      <PageHead title="Words" back={{ href: "/library", label: "Library" }} />
      <WordTabs at="/words" />
      <WordBrowser words={items} />
    </div>
  );
}
