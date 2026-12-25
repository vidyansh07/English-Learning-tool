/** Five lock pins. They start uneven and line up, one per round, until the lock is open. */
import type { CSSProperties } from "react";
import { Icon } from "@/components/ui";
import m from "./memory.module.css";

const HEIGHTS = [46, 84, 32, 70, 54];
export function Pins({ labels, at, done }: { labels: readonly string[]; /** Current step, from 0. */ at: number; /** All finished. */ done?: boolean }) {
  return (
    <ol className={m.pins} aria-label={done ? "All steps done" : `Step ${at + 1} of ${labels.length}: ${labels[at]}`}>
      {labels.map((l, i) => { const past = done || i < at; return (
        <li key={l} className={past ? m.pinDone : i === at ? m.pinNow : undefined} aria-current={!done && i === at ? "step" : undefined}>
          <span className={m.pinSlot}><span className={m.pin} style={{ "--h": `${HEIGHTS[i % HEIGHTS.length]}%` } as CSSProperties}>{past && <Icon name="check" size={14} />}</span></span>
          <span className={m.pinLabel}>{l}</span>
        </li>); })}
    </ol>
  );
}
