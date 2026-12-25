/**
 * The voice and the microphone take turns. An open microphone hears the speaker, and then the app would
 * score its own voice as the learner's. The microphone goes first:
 *  - when it opens, every sound stops;
 *  - while it is open, the voice may not start, and the screen with the microphone can say why.
 */
export interface MicOwner { /** Another part of the screen opened the microphone: close this one. */ yield: () => void; /** The voice asked to speak and had to wait. */ refused?: () => void }

let owner: MicOwner | null = null;
const sounds = new Set<() => void>();

export const micIsOn = () => owner !== null;
/** `stop` runs each time the microphone opens. */
export function onMicOpen(stop: () => void): () => void { sounds.add(stop); return () => { sounds.delete(stop); }; }
/** Call before the microphone opens. Returns a function that gives the turn back; it is safe to call it twice. */
export function takeMic(me: MicOwner): () => void {
  const before = owner;
  owner = me;
  before?.yield();
  sounds.forEach((stop) => stop());
  return () => { if (owner === me) owner = null; };
}
/** Ask before making a sound with a voice in it. */
export function voiceMaySpeak(): boolean { if (!owner) return true; owner.refused?.(); return false; }
