"use client";
import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { Skeleton } from "@/components/ui";
import type { GameProps } from "./contract";

const load = (f: () => Promise<{ default: ComponentType<GameProps> }>) => dynamic(f, { loading: () => <Skeleton h={360} /> });
/** Custom games by id. Each loads only when it is opened. */
export const CUSTOM_GAMES: Record<string, ComponentType<GameProps>> = {
  "memory-flip": load(() => import("./MemoryFlip")),
  "swipe-sort": load(() => import("./SwipeSort")),
  "word-burrow": load(() => import("./WordBurrow")),
  "word-rain": load(() => import("./WordRain")),
  "tick-talk": load(() => import("./TickTalk")),
  "filler-free": load(() => import("./FillerFree")),
  "jargon-taboo": load(() => import("./JargonTaboo")),
  "three-listeners": load(() => import("./ThreeListeners")),
  "pitch-spinner": load(() => import("./PitchSpinner")),
  "brain-lock": load(() => import("./BrainLock")),
  "story-retell": load(() => import("./StoryRetell")),
  "client-chat": load(() => import("./ClientChat")),
  "role-play": load(() => import("./RolePlay")),
  boss: load(() => import("./Boss")),
};
