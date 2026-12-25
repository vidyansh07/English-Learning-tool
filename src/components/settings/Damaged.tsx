"use client";
/** Saved progress that could not be read: say so, and hand over the copy that was kept. */
import { useState } from "react";
import { Button, LinkButton, Notice } from "@/components/ui";
import { useStore } from "@/store/store";
import { dropDamaged, exportDamaged, hasDamaged } from "./backup";

export function Damaged({ away }: { /** Not on the settings page: link to the part where a backup is loaded. */ away?: boolean }) {
  const damaged = useStore((st) => st.damaged), [safe, setSafe] = useState(false);
  if (!damaged || !hasDamaged()) return null; // another tab may have deleted it
  return (
    <Notice colour="wattle">
      <strong>Your saved progress on this device could not be read.</strong> Kooka started again from zero and kept the damaged copy. {safe ? "Look in your downloads for a file that starts with kooka-damaged." : "Download that copy and keep it."} If you have a backup file or an online copy, your progress comes back with it.
      <span className="row-wrap" style={{ marginTop: 10 }}>
        <Button size="small" colour="quiet" icon="download" onClick={() => setSafe(exportDamaged())}>Download the damaged copy</Button>
        {away && <LinkButton size="small" colour="quiet" href="/settings#data">Load a backup</LinkButton>}
        {safe && <Button size="small" colour="plain" onClick={dropDamaged}>Hide this message</Button>}
      </span>
    </Notice>
  );
}
