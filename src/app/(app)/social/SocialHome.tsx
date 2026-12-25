"use client";
import { useEffect, useState } from "react";
import { CoachSays } from "@/components/art/CoachSays";
import { LinkButton, PageHead, Segmented } from "@/components/ui";
import type { Hook, Rewrite, TrendWord } from "@/content/schema";
import { FixMine } from "./FixMine";
import { HookLibrary } from "./HookLibrary";
import { Rewrites } from "./Rewrites";
import { TrendWords } from "./TrendWords";
import s from "./social.module.css";

const TABS = [{ value: "hooks", label: "Hooks" }, { value: "words", label: "Words" }, { value: "channels", label: "Rewrites" }, { value: "mine", label: "Fix mine" }] as const;
type Tab = (typeof TABS)[number]["value"];
const isTab = (x: string): x is Tab => TABS.some((t) => t.value === x);

export function SocialHome({ hooks, trends, rewrites }: { hooks: Hook[]; trends: TrendWord[]; rewrites: Rewrite[] }) {
  const [tab, setTab] = useState<Tab>("hooks");
  // The address keeps the tab, so links such as /social#words open the right one.
  useEffect(() => {
    const read = () => { const h = location.hash.slice(1).replace("rewrites", "channels"); if (isTab(h)) setTab(h); };
    read(); window.addEventListener("hashchange", read); return () => window.removeEventListener("hashchange", read);
  }, []);
  const go = (t: Tab) => { setTab(t); history.replaceState(null, "", `#${t}`); };
  return (
    <div className="stack">
      <PageHead title="Social media English" />
      <CoachSays coach="roo" size={78}><p>People decide with their thumb. Say one true, clear thing first, and skip the words everybody else is using.</p></CoachSays>
      <div className={`${s.tabs} ${s.tight}`}><Segmented<Tab> label="Part of this page" value={tab} onChange={go} options={[...TABS]} /></div>
      {tab === "hooks" && <HookLibrary hooks={hooks} trends={trends} />}
      {tab === "words" && <TrendWords words={trends} />}
      {tab === "channels" && <Rewrites list={rewrites} onMine={() => go("mine")} />}
      {tab === "mine" && <FixMine trends={trends} />}
      <section className={s.play} aria-labelledby="play">
        <h2 id="play">Make it a reflex</h2>
        <div className="row-wrap"><LinkButton href="/play/hook-or-snooze" colour="wattle" icon="bolt">Hook or Snooze</LinkButton><LinkButton href="/play/tired-or-fresh" colour="jacaranda" icon="sparkle">Tired or Fresh</LinkButton><LinkButton href="/feed" colour="quiet" icon="down">Scroll the feed</LinkButton></div>
      </section>
    </div>
  );
}
