import type { Metadata } from "next";
import { VeryList } from "@/components/library/VeryList";
import { WordTabs } from "@/components/library/WordTabs";
import c from "@/components/library/common.module.css";
import { PageHead } from "@/components/ui";
import type { Upgrade } from "@/content/schema";
import data from "@/content/generated/upgrades.json";

export const metadata: Metadata = { title: "Instead of very", description: "One strong word for very good, very big, very tired and many more." };

export default function VeryPage() {
  return (
    <div className={c.shelf}>
      <PageHead title="Instead of very" back={{ href: "/library", label: "Library" }} />
      <WordTabs at="/words/very" />
      <VeryList items={data as Upgrade[]} />
    </div>
  );
}
