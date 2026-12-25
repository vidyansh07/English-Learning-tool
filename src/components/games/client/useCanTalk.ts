"use client";
import { useEffect, useState } from "react";
import { useAi } from "@/lib/ai";
import { canRecord, hasLiveRecognition } from "@/lib/speech/listen";
import { useSettings } from "@/store/store";
/** Can this device turn speech into text, and does the learner want to speak right now? */
export function useCanTalk(): boolean {
  const ai = useAi(), { noMic } = useSettings(), [able, setAble] = useState(true);
  useEffect(() => setAble(hasLiveRecognition() || (ai.speech && canRecord())), [ai.speech]);
  return able && !noMic;
}
