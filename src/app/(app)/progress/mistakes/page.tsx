import type { Metadata } from "next";
import { Notebook } from "@/components/progress/Notebook";

export const metadata: Metadata = { title: "Mistakes notebook" };
export default function Page() { return <Notebook />; }
