import type { ReactNode } from "react";
import s from "./settings.module.css";

/** One part of the settings page. `id` is the anchor that other screens link to. */
export function Part({ id, title, intro, children }: { id: string; title: string; intro?: ReactNode; children: ReactNode }) {
  return <section id={id} className={s.part} aria-labelledby={`${id}-title`}><header><h2 id={`${id}-title`}>{title}</h2>{intro && <p className="muted">{intro}</p>}</header>{children}</section>;
}
/** Steps that stay folded away until they are needed. */
export function Steps({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) {
  return <details className={s.steps} open={open}><summary>{title}</summary><div>{children}</div></details>;
}
