import type { CSSProperties } from "react";
export type Colour = "lagoon" | "wattle" | "gum" | "bottlebrush" | "jacaranda" | "reef";
/** Sets --tint / --deep / --fill for a colour, for chips, bars and notices. Safe in server components: import it from this file there. */
export const tone = (c: Colour): CSSProperties => ({ "--tint": `var(--${c}-tint)`, "--deep": `var(--${c}-deep)`, "--fill": `var(--${c})` }) as CSSProperties;
