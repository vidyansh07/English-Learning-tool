"use client";
import { useEffect, useRef } from "react";
/** While `on`, the Back button asks first, and closing the tab shows the browser's own warning. */
export function useLeaveGuard(on: boolean, ask: () => void): void {
  const asked = useRef(ask);
  asked.current = ask;
  useEffect(() => {
    if (!on) return;
    const stay = () => window.history.pushState(null, "", window.location.href);
    stay(); // one extra step to catch the first Back
    const back = () => { stay(); asked.current(); };
    const close = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("popstate", back);
    window.addEventListener("beforeunload", close);
    return () => { window.removeEventListener("popstate", back); window.removeEventListener("beforeunload", close); };
  }, [on]);
}
