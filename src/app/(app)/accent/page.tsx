import type { Metadata } from "next";
import raw from "@/content/generated/sounds.json";
import type { SoundLesson } from "@/content/schema";
import { AccentHome } from "@/components/accent/AccentHome";
import { cardOf } from "@/components/accent/sounds";

export const metadata: Metadata = { title: "Accent lab" };
export default function Page() { return <AccentHome cards={(raw as unknown as SoundLesson[]).map(cardOf)} />; }
