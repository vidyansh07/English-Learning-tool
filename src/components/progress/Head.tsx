import type { ReactNode } from "react";
import s from "./progress.module.css";

/** A heading that says what the numbers below it mean. */
export const Head = ({ title, children }: { title: string; children?: ReactNode }) => <header className={s.head}><h2>{title}</h2>{children && <p className="muted">{children}</p>}</header>;
