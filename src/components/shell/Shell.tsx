"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Icon } from "@/components/ui";
import { Animal } from "@/components/art/Animal";
import { activeDays } from "@/store/state";
import { useData, useNow, useReady } from "@/store/store";
import { dayOf, streak } from "@/engine/days";
import { overall } from "@/engine/rating";
import { count, plural } from "@/components/progress/numbers";
import { OfflineBar } from "./Providers";
import { UnsavedBar } from "./UnsavedBar";
import s from "./shell.module.css";
import x from "./stats.module.css";

const TABS = [
  { href: "/", label: "Today", icon: "home", also: [] as string[] },
  { href: "/path", label: "Path", icon: "map", also: ["/lesson"] },
  { href: "/play", label: "Play", icon: "grid", also: [] },
  { href: "/talk", label: "Talk", icon: "mic", also: ["/exam", "/my-story", "/clients"] },
  { href: "/library", label: "Library", icon: "book", also: ["/words", "/grammar", "/blueprints", "/jargon", "/stories", "/phrases", "/accent", "/social", "/feed", "/listen"] },
];
/** The phone has room for five tabs. There the numbers at the top and Today lead to progress. */
const WIDE_ONLY = { href: "/progress", label: "Progress", icon: "chart", also: [] as string[] };

export function Logo({ className }: { className?: string }) {
  return <Link href="/" className={`${s.logo} ${className ?? ""}`}><Animal name="kookaburra" size={36} /><span>Kooka</span></Link>;
}
export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const active = (t: (typeof TABS)[number]) => (t.href === "/" ? path === "/" : [t.href, ...t.also].some((h) => path === h || path.startsWith(`${h}/`)));
  return (
    <div className={s.app}>
      <a href="#main" className={s.skip}>Skip to content</a>
      <header className={s.top}><Logo /><Stats /></header>
      <div className={x.bars}><OfflineBar /><UnsavedBar /></div>
      <main id="main" className={s.main} tabIndex={-1}>{children}</main>
      <nav className={s.tabs} aria-label="Main">
        <Logo className={s.railLogo} />
        {[...TABS, WIDE_ONLY].map((t) => <Link key={t.href} href={t.href} className={`${s.tab} ${t === WIDE_ONLY ? x.wideOnly : ""}`} aria-current={active(t) ? "page" : undefined}><Icon name={t.icon} size={25} />{t.label}</Link>)}
      </nav>
    </div>
  );
}
function Stats() {
  const ready = useReady(), data = useData(), now = useNow();
  const run = ready ? streak(activeDays(data), dayOf(now)) : null;
  const days = run?.current ?? 0, rating = ready ? count(overall(data.ratings)) : null;
  return <>
    <Link href="/progress" className={s.stat} aria-label={run ? `${plural(days, "day")} streak. Open progress` : "Progress"}><Icon name="flame" className={run?.doneToday ? s.flameOn : s.flame} /><span className={x.stat}><strong>{run ? days : "–"}</strong><small>{days === 1 ? "day" : "days"}</small></span></Link>
    <Link href="/progress" className={s.stat} aria-label={rating ? `Rating ${rating}. Open progress` : "Progress"}><Icon name="gem" className={s.gem} /><span className={x.stat}><strong>{rating ?? "–"}</strong><small>rating</small></span></Link>
    <Link href="/settings" className={s.stat} aria-label="Settings"><Icon name="gear" /></Link>
  </>;
}
/** Full-attention screens: games, lessons, tests. No tabs, one way out. */
export function FocusShell({ children }: { children: ReactNode }) {
  return <div className={s.focus}><OfflineBar /><UnsavedBar first /><main id="main" className={s.focusMain} tabIndex={-1}>{children}</main></div>;
}
