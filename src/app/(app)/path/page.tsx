import type { Metadata } from "next";
import { PathMap } from "./PathMap";

export const metadata: Metadata = { title: "Path" };
export default function Page() { return <PathMap />; }
