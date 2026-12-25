import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui";
import { Welcome } from "./Welcome";

export const metadata: Metadata = { title: "Welcome" };
export default function Page() { return <Suspense fallback={<Skeleton h={480} />}><Welcome /></Suspense>; }
