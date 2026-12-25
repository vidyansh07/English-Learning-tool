"use client";
/**
 * Put this on "/". A learner who has not met Kooka yet goes to /welcome as soon as saved progress is loaded.
 * A plain cover hides the home screen while that happens.
 */
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useProfile, useReady } from "@/store/store";

export function FirstVisit() {
  const ready = useReady(), { onboarded } = useProfile(), router = useRouter(), home = usePathname() === "/";
  const leave = ready && !onboarded && home;
  useEffect(() => { if (leave) router.replace("/welcome"); }, [leave, router]);
  return leave ? <div role="status" style={{ position: "fixed", inset: 0, zIndex: 80, display: "grid", placeItems: "center", background: "var(--bg)" }}><span className="sr">Opening your first visit</span></div> : null;
}
