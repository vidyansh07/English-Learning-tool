import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHead, Skeleton } from "@/components/ui";
import { Listen } from "./Listen";

export const metadata: Metadata = { title: "Listen and repeat", description: "Hands-free practice: hear a line, say it in the gap, hear it again." };
export default function Page() {
  return (
    <>
      <PageHead title="Listen and repeat">Hear a line, say it, hear it again.</PageHead>
      <Suspense fallback={<Skeleton h={480} />}><Listen /></Suspense>
    </>
  );
}
