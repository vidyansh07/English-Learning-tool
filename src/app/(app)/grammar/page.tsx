import type { Metadata } from "next";
import { GrammarHub } from "@/components/library/GrammarHub";
import c from "@/components/library/common.module.css";
import { PageHead } from "@/components/ui";
import type { GrammarRule } from "@/content/schema";
import data from "@/content/generated/grammar.json";

export const metadata: Metadata = { title: "Grammar", description: "A, an and the first, then every rule that Hindi speakers slip on in business English." };

export default function GrammarPage() {
  return (
    <div className={c.shelf}>
      <PageHead title="Grammar" back={{ href: "/library", label: "Library" }} />
      <GrammarHub rules={(data as GrammarRule[]).map(({ id, title, group }) => ({ id, title, group }))} />
    </div>
  );
}
