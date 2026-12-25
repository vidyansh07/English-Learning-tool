import { SayButton } from "@/components/ui";
import { plain } from "@/engine/text";
import c from "./common.module.css";

/** A sentence with its **target** marked, and a button to hear it. */
export function Example({ text }: { text: string }) {
  const parts = text.split(/\*\*(.+?)\*\*/);
  return <div className={c.quote}><p>{parts.map((p, i) => (i % 2 ? <mark key={i} className={c.mark}>{p}</mark> : p))}</p><SayButton text={plain(text)} /></div>;
}
