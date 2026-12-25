import type { Metadata } from "next";
import { AiDrill } from "@/components/progress/AiDrill";

export const metadata: Metadata = { title: "New drill" };
export default function Page() { return <AiDrill />; }
