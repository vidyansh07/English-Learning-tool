import type { Metadata } from "next";
import raw from "@/content/generated/phrases.json";
import type { Phrase } from "@/content/schema";
import { STAGE_INFO } from "../stages";
import { PhraseStage } from "./PhraseStage";

const all = raw as unknown as Phrase[];
export const dynamicParams = false;
export const generateStaticParams = () => STAGE_INFO.map((s) => ({ stage: s.id }));
type Props = { params: Promise<{ stage: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { stage } = await params;
  return { title: `${STAGE_INFO.find((s) => s.id === stage)?.title ?? "Phrases"}` };
}
export default async function Page({ params }: Props) {
  const { stage } = await params, at = STAGE_INFO.findIndex((s) => s.id === stage);
  return <PhraseStage info={STAGE_INFO[at]!} phrases={all.filter((p) => p.stage === stage).sort((a, b) => a.level - b.level)} previous={STAGE_INFO[at - 1]} next={STAGE_INFO[at + 1]} />;
}
