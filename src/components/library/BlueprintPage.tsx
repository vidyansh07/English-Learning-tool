"use client";
/** Holds the switch between reading a blueprint and practising it aloud. */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { TalkTask } from "@/components/talk/TalkTask";
import { Button, LinkButton } from "@/components/ui";
import { Icon } from "@/components/ui/icons";
import type { Blueprint } from "@/content/schema";
import { isWritten } from "./journey";
import c from "./common.module.css";

const Practise = createContext<{ blueprint: Blueprint; start: () => void } | null>(null);
export function BlueprintPage({ blueprint, children }: { blueprint: Blueprint; children: ReactNode }) {
  const [on, setOn] = useState(false), back = useRef<HTMLButtonElement>(null), was = useRef(false);
  useEffect(() => {
    if (on) { window.scrollTo({ top: 0, behavior: "instant" }); back.current?.focus({ preventScroll: true }); }
    else if (was.current) window.scrollTo({ top: 0, behavior: "instant" });
    was.current = on;
  }, [on]);
  if (on) return (
    <div className="stack">
      <button ref={back} type="button" className={c.backLink} style={{ background: "none", border: 0, padding: 0 }} onClick={() => setOn(false)}><Icon name="back" size={18} />Back to the script</button>
      <h1>{blueprint.title}</h1>
      <TalkTask blueprint={blueprint} game="blueprint" />
    </div>
  );
  return <Practise.Provider value={{ blueprint, start: () => setOn(true) }}>{children}</Practise.Provider>;
}
export function BlueprintButtons() {
  const { blueprint: b, start } = useContext(Practise)!;
  return <>
    <Button icon={isWritten(b) ? "pen" : "mic"} onClick={start}>{isWritten(b) ? "Practise writing" : "Practise aloud"}</Button>
    <LinkButton href={`/play/brain-lock?id=${b.id}`} colour="quiet" icon="lock">Learn it by heart</LinkButton>
  </>;
}
