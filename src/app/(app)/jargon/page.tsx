import type { Metadata } from "next";
import { JargonBrowser } from "@/components/library/JargonBrowser";
import c from "@/components/library/common.module.css";
import { PageHead } from "@/components/ui";
import type { JargonEntry } from "@/content/schema";
import data from "@/content/generated/jargon.json";

export const metadata: Metadata = { title: "Jargon in plain words", description: "AI, web, marketing, money, care and data terms, explained the way a client would understand." };

export default function JargonPage() {
  return (
    <div className={c.shelf}>
      <PageHead title="Jargon in plain words" back={{ href: "/library", label: "Library" }} />
      <JargonBrowser items={(data as JargonEntry[]).map(({ id, term, category, hindi, plain }) => ({ id, term, category, hindi, plain }))} />
    </div>
  );
}
