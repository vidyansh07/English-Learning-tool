import type { Metadata } from "next";
import { PairList } from "@/components/library/PairList";
import { WordTabs } from "@/components/library/WordTabs";
import c from "@/components/library/common.module.css";
import { PageHead } from "@/components/ui";
import type { ConfusingPair } from "@/content/schema";
import data from "@/content/generated/pairs.json";

export const metadata: Metadata = { title: "Easily confused words", description: "Revenue or profit? Affect or effect? The difference in one breath, then a quick test." };

export default function PairsPage() {
  return (
    <div className={c.shelf}>
      <PageHead title="Easily confused" back={{ href: "/library", label: "Library" }} />
      <WordTabs at="/words/pairs" />
      <PairList pairs={data as ConfusingPair[]} />
    </div>
  );
}
