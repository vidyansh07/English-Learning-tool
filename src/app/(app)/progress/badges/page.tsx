import type { Metadata } from "next";
import { Badges } from "@/components/progress/Badges";

export const metadata: Metadata = { title: "Badges" };
export default function Page() { return <Badges />; }
