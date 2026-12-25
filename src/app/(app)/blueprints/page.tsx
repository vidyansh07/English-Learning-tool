import type { Metadata } from "next";
import { BlueprintBrowser } from "@/components/library/BlueprintBrowser";
import c from "@/components/library/common.module.css";
import { PageHead } from "@/components/ui";
import type { Blueprint } from "@/content/schema";
import data from "@/content/generated/blueprints.json";

export const metadata: Metadata = { title: "Blueprints", description: "What to say at every step with a client, from the first hello to the signed deal." };

export default function BlueprintsPage() {
  const items = (data as Blueprint[]).map(({ id, title, stage, channel, domain, seconds, goal, level }) => ({ id, title, stage, channel, domain, seconds, goal, level })).sort((a, b) => a.level - b.level).map(({ level: _, ...b }) => b);
  return (
    <div className={c.shelf}>
      <PageHead title="Blueprints" back={{ href: "/library", label: "Library" }}>What to say at every step with a client, from hello to signed.</PageHead>
      <BlueprintBrowser items={items} />
    </div>
  );
}
