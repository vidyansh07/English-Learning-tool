"use client";
import { useEffect, useMemo, useState } from "react";
import type { PackName } from "@/content/schema";
import { loadPacks, type Library } from "@/content/load";
import { makersFrom, numberMakers, type Maker } from "@/engine/makers";
import { buildSession, CORE_PACKS, type Learner, type SessionSpec } from "@/engine/session";
import { readyFacts } from "@/engine/facts/checks";
import type { Exercise } from "@/engine/types";
import { weakTags } from "@/engine/stuck";
import { snapshot, useProfile, useReady, useStore } from "@/store/store";

/** Load packs once and turn them into exercise makers. `makers` is null while loading. */
export function useMakers(packs: readonly PackName[] = CORE_PACKS): { makers: Maker[] | null; lib: Library | null; error: boolean; retry: () => void } {
  const ready = useReady(), profile = useProfile();
  const [lib, setLib] = useState<Library | null>(null), [error, setError] = useState(false), [n, setN] = useState(0);
  const key = packs.join();
  useEffect(() => {
    let on = true;
    setError(false);
    loadPacks(key.split(",") as PackName[]).then((l) => { if (on) setLib(l as Library); }, () => { if (on) setError(true); });
    return () => { on = false; };
  }, [key, n]);
  const makers = useMemo(() => (lib && ready ? [...makersFrom(lib, readyFacts(profile)), ...numberMakers()] : null), [lib, ready, profile]);
  return { makers, lib, error, retry: () => setN((x) => x + 1) };
}

/** What the session builder needs to know about the learner, read once when a session starts. */
export function currentLearner(): Learner {
  const s = snapshot(useStore.getState()), now = Date.now();
  return { cards: s.cards, ratings: s.ratings, weakTags: weakTags(s, now), now, noMic: s.settings.value.noMic, noAudio: s.settings.value.noAudio };
}
export const newSession = (makers: Maker[], spec: SessionSpec): Exercise[] => buildSession(makers, spec, currentLearner(), Math.random);
