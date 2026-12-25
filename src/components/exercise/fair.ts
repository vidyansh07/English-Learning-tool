/** newSession, minus the questions this learner cannot do right now, and never the same question twice. */
import type { Maker } from "@/engine/makers";
import { AUDIO_KINDS, MIC_KINDS, type SessionSpec } from "@/engine/session";
import type { Exercise } from "@/engine/types";
import { newSession } from "@/lib/useMakers";
import { useStore } from "@/store/store";

/**
 * Number drills choose their type (pick, say or listen) and their amount only when they are built. So a filter on
 * makers can neither keep a speaking question away from a learner with no microphone nor stop two makers
 * from asking about the same amount. Check the built questions here, and refill.
 */
export function fairSession(makers: Maker[], spec: SessionSpec, wanted: (x: Exercise) => boolean = () => true): Exercise[] {
  const { noMic, noAudio } = useStore.getState().settings.value, have = new Set<string>();
  const good = (x: Exercise) => !have.has(x.card) && wanted(x) && !(noMic && MIC_KINDS.includes(x.kind)) && !(noAudio && AUDIO_KINDS.includes(x.kind));
  const out: Exercise[] = [];
  // Stop when a few sessions in a row bring nothing new: a small topic can hold fewer questions than we want.
  for (let dry = 0; dry < 8 && out.length < spec.count; ) {
    const before = out.length;
    for (const x of newSession(makers, spec)) if (out.length < spec.count && good(x)) { have.add(x.card); out.push(x); }
    if (out.length === before) dry++;
  }
  return out;
}
