"use client";
import { useSearchParams } from "next/navigation";
import { Segmented, Skeleton } from "@/components/ui";
import { SLOTS, type Blueprint } from "@/content/schema";
import { useReady } from "@/store/store";
import { Facts } from "./Facts";
import { Scripts } from "./Scripts";

/** The open tab and step live in the address, so the back button and links from other pages work. */
const show = (q: string) => { window.history.pushState(null, "", `/my-story${q}`); window.scrollTo({ top: 0 }); };
export function MyStory({ blueprints }: { blueprints: Blueprint[] }) {
  const ready = useReady(), q = useSearchParams();
  const tab = q.get("tab") === "scripts" ? "scripts" : "facts", step = Math.min(2, Math.max(0, Number(q.get("step") ?? 1) - 1 || 0)), focus = SLOTS.find((x) => x === q.get("fix"));
  return (
    <div className="stack-l">
      <Segmented label="My Story" value={tab} onChange={(t) => show(t === "scripts" ? "?tab=scripts" : "")} options={[{ value: "facts", label: "My facts" }, { value: "scripts", label: "My scripts" }]} />
      {!ready ? <Skeleton h={420} /> : tab === "facts" ? <Facts step={step} focus={focus} onStep={(n) => show(n ? `?step=${n + 1}` : "")} onScripts={() => show("?tab=scripts")} /> : <Scripts blueprints={blueprints} onFacts={(n, slot) => show(`?step=${n + 1}${slot ? `&fix=${slot}` : ""}`)} />}
    </div>
  );
}
