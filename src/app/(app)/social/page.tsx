import type { Metadata } from "next";
import hooks from "@/content/generated/hooks.json";
import rewrites from "@/content/generated/rewrites.json";
import trends from "@/content/generated/trends.json";
import type { Hook, Rewrite, TrendWord } from "@/content/schema";
import { SocialHome } from "./SocialHome";

export const metadata: Metadata = { title: "Social media English" };
export default function Page() {
  return <SocialHome hooks={hooks as unknown as Hook[]} trends={trends as unknown as TrendWord[]} rewrites={rewrites as unknown as Rewrite[]} />;
}
