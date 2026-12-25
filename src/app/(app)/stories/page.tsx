import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import stories from "@/content/generated/stories.json";
import { DOMAINS, type Story } from "@/content/schema";
import { STAGE_LABEL } from "@/engine/makers";
import { capital } from "@/engine/text";
import { Shelf, type ShelfStory } from "./Shelf";

export const metadata: Metadata = { title: "Stories" };

const all = stories as Story[];
/** One from each field in turn, so the shelf never looks like a wall of one topic. */
const mixed = DOMAINS.map((d) => all.filter((s) => s.domain === d)).flatMap((l, d) => l.map((s, i) => ({ s, at: i * 10 + d }))).sort((a, b) => a.at - b.at).map((x) => x.s);
/** Only what the list shows, so the page stays light. */
const list: ShelfStory[] = mixed.map((s) => ({ id: s.id, title: s.title, domain: s.domain, stage: s.stage, level: s.level, about: capital(STAGE_LABEL[s.stage]), first: s.paragraphs[0]!.match(/^.*?[.!?]['"]?(?=\s|$)/)?.[0] ?? s.paragraphs[0]! }));

export default function Page() {
  return (
    <>
      <PageHead title="Stories" back={{ href: "/library", label: "Library" }}>Short stories about work with clients. Hear one, then tell it in your own words.</PageHead>
      <Shelf list={list} />
    </>
  );
}
