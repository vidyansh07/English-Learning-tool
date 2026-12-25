import type { Metadata } from "next";
import { Arcade } from "@/components/play/Arcade";

export const metadata: Metadata = { title: "Play" };
export default function Page() { return <Arcade />; }
