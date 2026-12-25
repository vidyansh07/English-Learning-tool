import { highlight } from "./search";
import c from "./common.module.css";

/** Text with the searched words marked. */
export function Marked({ text, query }: { text: string; query: string }) {
  return <>{highlight(text, query).map((p, i) => (p.on ? <mark key={i} className={c.found}>{p.text}</mark> : p.text))}</>;
}
