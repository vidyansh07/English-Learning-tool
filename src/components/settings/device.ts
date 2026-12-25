"use client";
import { useSyncExternalStore } from "react";

export type Device = "android" | "iphone" | "windows" | "mac" | "other";
function detect(): Device {
  const ua = navigator.userAgent;
  // iPads call themselves Macs, but only they have a touch screen.
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "iphone";
  return /Android/.test(ua) ? "android" : /Windows/.test(ua) ? "windows" : /Macintosh/.test(ua) ? "mac" : "other";
}
const never = () => () => {};
export const useDevice = (): Device => useSyncExternalStore(never, detect, () => "other");
/** True when the app was opened from its own icon. */
export const useInstalled = (): boolean => useSyncExternalStore(never, () => matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true, () => false);
