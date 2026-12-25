import type { Metadata } from "next";
import raw from "@/content/generated/sounds.json";
import type { SoundLesson } from "@/content/schema";
import { SoundPage } from "@/components/accent/SoundPage";
import { cardOf, inSection, SECTIONS } from "@/components/accent/sounds";

const sounds = raw as unknown as SoundLesson[];
/** Same order as the accent lab, so "next" goes where the list goes. */
const ordered = SECTIONS.flatMap((x) => inSection(x, sounds));

export const dynamicParams = false;
export const generateStaticParams = () => sounds.map((s) => ({ id: s.id }));
type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `${sounds.find((s) => s.id === id)?.title ?? "Sound"}` };
}
export default async function Page({ params }: Props) {
  const { id } = await params, at = ordered.findIndex((s) => s.id === id), lesson = ordered[at]!;
  const near = (i: number) => (ordered[i] ? cardOf(ordered[i]) : undefined);
  return <SoundPage lesson={lesson} previous={near(at - 1)} next={near(at + 1)} />;
}
