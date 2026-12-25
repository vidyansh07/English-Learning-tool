"use client";
import { readyFacts } from "@/engine/facts/checks";
import { useProfile } from "@/store/store";

/** The learner's business facts, ready to drop into sentences: small slips repaired, broken answers left out. */
export const useFacts = () => readyFacts(useProfile());
