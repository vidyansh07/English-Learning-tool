"use client";
import Link from "next/link";
import { useMemo } from "react";
import { Animal, type AnimalName } from "@/components/art/Animal";
import { Icon } from "@/components/ui";
import { league, TIERS } from "@/engine/rewards";
import type { State } from "@/store/state";
import { ordinal } from "@/components/progress/numbers";
import s from "./home.module.css";

export function LeagueLine({ data, now }: { data: State; now: number }) {
  const l = useMemo(() => league(data, now), [data, now]), ahead = l.rows[l.place - 2];
  return (
    <Link href="/progress/league" className={s.league}>
      <Animal name={(ahead?.animal ?? "kookaburra") as AnimalName} mood={ahead ? "calm" : "wow"} size={64} />
      <span className={`grow ${s.text}`}><strong>{ordinal(l.place)} in the {TIERS[l.tier]} league.</strong> {ahead ? `${ahead.name} the ${ahead.animal} is ${(ahead.xp - l.rows[l.place - 1]!.xp).toLocaleString("en-AU")} XP ahead.` : "Nobody is ahead of you."}</span>
      <Icon name="chevron" />
    </Link>
  );
}
