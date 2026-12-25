import type { Metadata } from "next";
import { LeagueTable } from "@/components/progress/LeagueTable";

export const metadata: Metadata = { title: "League" };
export default function Page() { return <LeagueTable />; }
