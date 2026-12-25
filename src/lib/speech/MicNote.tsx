"use client";
/** What went wrong with the microphone, and buttons to use what was already said. Shows nothing when all is well. */
import { useEffect, useRef, type ReactNode } from "react";
import { Button, Notice } from "@/components/ui";
import { problemText, type Listener } from "./listen";

export function MicNote({ mic, onUse, use = "Use these words", children }: { mic: Listener; /** `asIs`: use the words that are there, do not send the recording. */ onUse: (asIs?: boolean) => void; /** Button text for kept words. */ use?: string; /** More buttons, for example "Start again". */ children?: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), show = mic.state === "idle" && mic.problem, kept = mic.kept;
  // The way to save the words must be on the screen, above the menu bar of a phone.
  useEffect(() => { if (show && kept) box.current?.scrollIntoView({ block: "nearest" }); }, [show, kept]);
  if (!show) return null;
  return (
    <div className="stack-s" style={{ width: "100%", scrollMarginBottom: 96 }} role="alert" ref={box}>
      <Notice colour={mic.kept ? "wattle" : "bottlebrush"}>{problemText(mic)}</Notice>
      {(mic.kept || children) && <div className="row-wrap">
        {mic.kept === "words" && <Button size="small" icon="check" onClick={() => onUse()}>{use}</Button>}
        {mic.kept === "recording" && <Button size="small" icon="refresh" onClick={() => onUse()}>Send it again</Button>}
        {mic.kept === "recording" && mic.live && <Button size="small" colour="quiet" onClick={() => onUse(true)}>{use}</Button>}
        {children}
      </div>}
    </div>
  );
}
