import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui";
import { GAMES, gameById } from "@/engine/games";
import { PlayScreen } from "./PlayScreen";
import { SPECIAL, isSpecial } from "./recipes";

type Props = { params: Promise<{ game: string }> };
export const generateStaticParams = () => [...GAMES.map((g) => g.id), ...Object.keys(SPECIAL)].map((game) => ({ game }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { game } = await params;
  return { title: gameById(game)?.title ?? (isSpecial(game) ? SPECIAL[game].title : "Game not found") };
}
export default async function Page({ params }: Props) {
  const { game } = await params;
  if (!gameById(game) && !isSpecial(game)) notFound();
  return <Suspense fallback={<Skeleton h={420} />}><PlayScreen id={game} /></Suspense>;
}
