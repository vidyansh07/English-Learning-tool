"use client";
import { useEffect, useMemo, useState } from "react";
import { Button, IconButton, SayButton } from "@/components/ui";
import { loadPack } from "@/content/load";
import type { Blueprint, Stage } from "@/content/schema";
import { useFacts } from "@/lib/useFacts";
import { stageName } from "./logic";
import { startersFor } from "./live";
import s from "./live.module.css";

/** One sentence to start with, taken from the blueprints for this part of the talk. */
export function HintCard({ stage, domain, yours, onClose }: { stage: Stage; domain: string; yours: number; onClose: () => void }) {
  const me = useFacts(), [all, setAll] = useState<Blueprint[] | null>(null), [failed, setFailed] = useState(false), [i, setI] = useState(0);
  useEffect(() => { let on = true; loadPack("blueprints").then((x) => { if (on) setAll(x); }, () => { if (on) setFailed(true); }); return () => { on = false; }; }, []);
  const list = useMemo(() => (all ? startersFor(all, stage, domain, yours, me) : []), [all, stage, domain, yours, me]);
  const now = list[i % Math.max(1, list.length)];
  return (
    <div className={s.hint} role="status">
      <div className="between"><strong>{stageName(stage)}{now && `: ${now.label.toLowerCase()}`}</strong><IconButton name="x" label="Close the hint" onClick={onClose} /></div>
      {now ? <><p className={s.starter}>{now.text}</p><p className="small">{now.purpose}</p><div className="between"><SayButton text={now.text} slow />{list.length > 1 && <Button colour="plain" size="small" icon="refresh" onClick={() => setI(i + 1)}>Another start</Button>}</div></>
        : <p>{failed || all ? "Say what you heard, then ask one question about it." : "Finding a good first sentence…"}</p>}
    </div>
  );
}
