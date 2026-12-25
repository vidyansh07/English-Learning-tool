"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { refreshAi } from "@/lib/ai";
import { startStore, useOnline, useSettings, useReady, useStore } from "@/store/store";
import { useAutoSync, useSync } from "@/lib/sync";
import { rememberPage, startOffline } from "@/lib/offline";
import { playSound } from "@/lib/sfx";
import { Icon, IconButton } from "@/components/ui";
import s from "./shell.module.css";

export function Providers({ children }: { children: React.ReactNode }) {
  const theme = useSettings().theme, ready = useReady();
  useEffect(() => { startStore(); }, []);
  useAutoSync();
  // Signing in or out can open or close the AI features.
  const email = useSync((x) => x.email), seen = useRef(email);
  useEffect(() => { if (seen.current !== email) { seen.current = email; void refreshAi(); } }, [email]);
  useEffect(() => {
    if (!ready) return;
    const dark = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => { document.documentElement.dataset.theme = theme === "system" ? (dark.matches ? "dark" : "light") : theme; };
    localStorage.setItem("kooka-theme", theme);
    apply();
    dark.addEventListener("change", apply);
    return () => dark.removeEventListener("change", apply);
  }, [theme, ready]);
  useEffect(() => { if (ready) startOffline(); }, [ready]);
  const path = usePathname();
  useEffect(() => { const t = setTimeout(() => rememberPage(path), 1500); return () => clearTimeout(t); }, [path]);
  return <>{children}<BadgeToasts /></>;
}

function BadgeToasts() {
  const fresh = useStore((st) => st.fresh), clear = useStore((st) => st.clearFresh);
  useEffect(() => { if (!fresh.length) return; playSound("win"); const t = setTimeout(clear, 6000); return () => clearTimeout(t); }, [fresh, clear]);
  return <div className={s.toasts} role="status" aria-live="polite">{fresh.slice(-2).map((b) => <div key={b.id} className={s.toast}><span className={s.toastIcon}><Icon name={b.icon} size={26} /></span><span className="grow"><strong>New badge: {b.title}</strong><br /><span className="small">{b.how}</span></span><IconButton name="x" label="Close" onClick={clear} style={{ color: "inherit" }} /></div>)}</div>;
}
export function OfflineBar() {
  const online = useOnline();
  return online ? null : <p className={s.offline} role="status">You are offline. Games still work; voice typing and AI need the internet.</p>;
}
