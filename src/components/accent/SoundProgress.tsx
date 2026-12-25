"use client";
import { useMemo } from "react";
import { Chip, type Colour } from "@/components/ui";
import { tagStats, type TagStat } from "@/engine/stuck";
import { useData, useNow, useReady } from "@/store/store";
import { LEVEL_TEXT, levelOf, type Level } from "./sounds";

/** Accuracy per sound over the last ten answers in two months. Null until saved progress is loaded. */
export function useSoundStats(): Map<string, TagStat> | null {
  const ready = useReady(), data = useData(), now = useNow();
  return useMemo(() => (ready ? new Map(tagStats(data, now, 10, 60).map((t) => [t.tag, t])) : null), [ready, data, now]);
}
export const LEVEL_COLOUR: Record<Level, Colour | undefined> = { new: undefined, started: "lagoon", weak: "bottlebrush", growing: "wattle", clear: "gum" };

export function SoundProgress({ id }: { id: string }) {
  const stat = useSoundStats()?.get(id), level = levelOf(stat);
  if (!stat) return null;
  return <Chip colour={LEVEL_COLOUR[level]} icon={level === "clear" ? "check" : undefined}>{LEVEL_TEXT[level]}: {stat.right} of your last {stat.seen} right</Chip>;
}
