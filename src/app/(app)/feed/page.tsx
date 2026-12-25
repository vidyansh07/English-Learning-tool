import type { Metadata } from "next";
import { Feed } from "./Feed";

export const metadata: Metadata = { title: "Feed", description: "One line at a time: phrases, hooks and stronger words to swipe through." };
export default function Page() { return <Feed />; }
