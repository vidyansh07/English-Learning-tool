import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { Melody } from "@/components/accent/Melody";

export const metadata: Metadata = { title: "See your melody" };
export default function Page() {
  return <><PageHead title="See your melody" back={{ href: "/accent", label: "Accent lab" }}>Where your voice goes at the end tells a client if you are sure, asking, or not finished.</PageHead><Melody /></>;
}
