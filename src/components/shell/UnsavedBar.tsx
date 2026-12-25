"use client";
/** Shown on every screen while the browser refuses to save: storage is full, or blocked in a private window. */
import { Button } from "@/components/ui";
import { exportBackup } from "@/components/settings/backup";
import { useStore } from "@/store/store";
import x from "./stats.module.css";

export function UnsavedBar({ first }: { /** Nothing above it: keep clear of the edge and the camera of a phone. */ first?: boolean }) {
  const unsaved = useStore((st) => st.unsaved);
  if (!unsaved) return null;
  return (
    <div className={x.unsaved} data-first={first} role="alert">
      <p>Your progress is not being saved. This browser&apos;s storage is full or blocked. Save a backup before you close Kooka.</p>
      <Button size="small" colour="bottlebrush" icon="download" onClick={exportBackup}>Save a backup</Button>
    </div>
  );
}
