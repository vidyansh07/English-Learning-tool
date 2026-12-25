import type { Metadata } from "next";
import { Scorecard } from "@/components/progress/Scorecard";

export const metadata: Metadata = { title: "Progress" };
export default function Page() { return <Scorecard />; }
