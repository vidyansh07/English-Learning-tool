import Link from "next/link";
import c from "./common.module.css";

export interface PagerLink { href: string; title: string }
/** Previous and next page in the same shelf. */
export function Pager({ prev, next, what }: { prev?: PagerLink; next?: PagerLink; what: string }) {
  return (
    <nav className={c.pager} aria-label={`More ${what}s`}>
      {prev && <Link href={prev.href}><span>Previous {what}</span><strong>{prev.title}</strong></Link>}
      {next && <Link href={next.href}><span>Next {what}</span><strong>{next.title}</strong></Link>}
    </nav>
  );
}
