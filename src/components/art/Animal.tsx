/** The cast of Kooka: 18 Australian animals, five moods, one family. Shared eyes, brows and mouths are in animals/parts.tsx. */
import type { ComponentType, CSSProperties } from "react";
import { Bilby } from "./animals/Bilby";
import { Cockatoo } from "./animals/Cockatoo";
import { Crocodile } from "./animals/Crocodile";
import { Dingo } from "./animals/Dingo";
import { Echidna } from "./animals/Echidna";
import { Emu } from "./animals/Emu";
import { Galah } from "./animals/Galah";
import { Goanna } from "./animals/Goanna";
import { Kangaroo } from "./animals/Kangaroo";
import { Koala } from "./animals/Koala";
import { Kookaburra } from "./animals/Kookaburra";
import { Lyrebird } from "./animals/Lyrebird";
import { Numbat } from "./animals/Numbat";
import { Penguin } from "./animals/Penguin";
import { Platypus } from "./animals/Platypus";
import { Possum } from "./animals/Possum";
import { Quokka } from "./animals/Quokka";
import { Wombat } from "./animals/Wombat";

export type AnimalName = "kookaburra" | "echidna" | "platypus" | "wombat" | "lyrebird" | "kangaroo" | "koala" | "emu" | "quokka" | "possum" | "galah" | "goanna" | "dingo" | "penguin" | "bilby" | "cockatoo" | "numbat" | "crocodile";
export type Mood = "calm" | "happy" | "thinking" | "oops" | "wow";

const CAST: Record<AnimalName, ComponentType<{ mood: Mood }>> = {
  kookaburra: Kookaburra, echidna: Echidna, platypus: Platypus, wombat: Wombat, lyrebird: Lyrebird, kangaroo: Kangaroo, koala: Koala, emu: Emu, quokka: Quokka,
  possum: Possum, galah: Galah, goanna: Goanna, dingo: Dingo, penguin: Penguin, bilby: Bilby, cockatoo: Cockatoo, numbat: Numbat, crocodile: Crocodile,
};

export function Animal({ name, mood = "calm", size = 96, title }: { name: AnimalName; mood?: Mood; size?: number; /** Leave out when nearby text already names the animal. */ title?: string }) {
  const Art = CAST[name];
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true} data-animal={name} data-mood={mood} overflow="visible" style={{ "--blink": `${-(name.length * 0.7).toFixed(1)}s` } as CSSProperties}>
      <Art mood={mood} />
    </svg>
  );
}
