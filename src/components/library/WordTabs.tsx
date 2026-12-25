import Link from "next/link";
import c from "./common.module.css";

const TABS = [{ href: "/words", label: "Stronger words" }, { href: "/words/very", label: "Instead of very" }, { href: "/words/pairs", label: "Easily confused" }];
export function WordTabs({ at }: { at: string }) {
  return <nav className={c.tabs} aria-label="Word shelves">{TABS.map((t) => <Link key={t.href} href={t.href} aria-current={t.href === at ? "page" : undefined}>{t.label}</Link>)}</nav>;
}
