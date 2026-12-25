import type { Metadata } from "next";
import raw from "@/content/generated/phrases.json";
import type { Phrase } from "@/content/schema";
import { PhraseHome } from "./PhraseHome";
import { STAGE_INFO } from "./stages";

export const metadata: Metadata = { title: "Client phrases" };
export default function Page() {
  const all = raw as unknown as Phrase[];
  const stages = STAGE_INFO.map((s) => { const mine = all.filter((p) => p.stage === s.id); const short = [...mine].sort((a, b) => Math.abs(a.text.length - 42) - Math.abs(b.text.length - 42))[0]; return { ...s, count: mine.length, sample: short?.text ?? "" }; });
  return <PhraseHome stages={stages} total={all.length} />;
}
