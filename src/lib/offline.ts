"use client";
/** Ask the service worker to save the whole app for offline use, once the page is quiet. */
import { GAMES } from "@/engine/games";
import { nextLesson, LESSONS } from "@/engine/curriculum";
import { useStore } from "@/store/store";

const HUBS = ["/", "/path", "/play", "/talk", "/library", "/progress", "/progress/mistakes", "/progress/badges", "/progress/league", "/settings", "/feed", "/listen", "/words", "/words/pairs", "/words/very", "/grammar", "/blueprints", "/jargon", "/stories", "/phrases", "/accent", "/accent/stress", "/accent/aussie", "/accent/melody", "/social", "/my-story", "/clients", "/exam", "/welcome"];

export function startOffline(): void {
  if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
  const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  const warm = async () => {
    const reg = await navigator.serviceWorker.ready;
    if (!navigator.onLine) return;
    const lessons = useStore.getState().lessons, next = LESSONS.findIndex((l) => l.id === nextLesson(lessons)?.id);
    // The next few lessons: as much as you could finish on one long trip.
    const ahead = next < 0 ? [] : LESSONS.slice(next, next + 8).map((l) => `/lesson/${l.id}`);
    // Data saver is on: keep only what a daily session needs.
    if (saver) { reg.active?.postMessage({ type: "save", pages: ["/", "/path", "/play/daily", "/play/review", ...ahead.slice(0, 1)] }); return; }
    reg.active?.postMessage({ type: "warm", pages: [...HUBS, ...["daily", "review", "fix", "skill", ...GAMES.map((g) => g.id)].map((g) => `/play/${g}`), ...ahead] });
  };
  navigator.serviceWorker.register("/sw.js").then(() => setTimeout(() => void warm(), 6000)).catch(() => {});
}

/** Pages opened by tapping inside the app are not full page loads, so tell the service worker about them. */
export function rememberPage(path: string): void {
  if (process.env.NODE_ENV !== "production" || !navigator.onLine) return;
  navigator.serviceWorker?.controller?.postMessage({ type: "save", pages: [path] });
}
