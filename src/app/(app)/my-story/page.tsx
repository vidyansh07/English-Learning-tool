import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHead, Skeleton } from "@/components/ui";
import blueprints from "@/content/generated/blueprints.json";
import type { Blueprint } from "@/content/schema";
import { MyStory } from "./MyStory";
import { SCRIPT_IDS } from "./plan";

export const metadata: Metadata = { title: "My Story" };

export default function Page() {
  const mine = SCRIPT_IDS.map((id) => (blueprints as Blueprint[]).find((b) => b.id === id)).filter((b): b is Blueprint => Boolean(b));
  return (
    <>
      <PageHead title="My Story" back={{ href: "/talk", label: "Talk" }}>Type your facts once. Every script, role-play and practice sentence then sounds like you.</PageHead>
      <Suspense fallback={<Skeleton h={420} />}><MyStory blueprints={mine} /></Suspense>
    </>
  );
}
