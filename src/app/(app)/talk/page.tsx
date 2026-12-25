import type { Metadata } from "next";
import { TalkHome } from "./TalkHome";

export const metadata: Metadata = { title: "Talk", description: "Speak for a minute, get a scorecard, and train with speaking games." };
export default function Page() { return <TalkHome />; }
