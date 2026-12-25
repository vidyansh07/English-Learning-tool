import type { Metadata } from "next";
import { Exam } from "./Exam";

export const metadata: Metadata = { title: "Business Speaking Test" };
export default function Page() { return <Exam />; }
