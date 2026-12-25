/** Scroll something into view, without the glide for people who asked for less motion. */
export function bringIntoView(el: Element | null | undefined, block: ScrollLogicalPosition): void {
  el?.scrollIntoView({ block, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}
