import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui";
import { LESSONS, lessonById } from "@/engine/curriculum";
import { LessonScreen } from "./LessonScreen";

type Props = { params: Promise<{ id: string }> };
export const generateStaticParams = () => LESSONS.map((l) => ({ id: l.id }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const l = lessonById((await params).id);
  return { title: l ? `${l.title}: ${l.unit.title}` : "Lesson not found" };
}
export default async function Page({ params }: Props) {
  const { id } = await params;
  if (!lessonById(id)) notFound();
  return <Suspense fallback={<Skeleton h={420} />}><LessonScreen id={id} /></Suspense>;
}
