import s from "./beats.module.css";

/** A word as beats: one big dot for the strong part, small dots for the rest. */
export function Beats({ syllables, stress, size = "m", play }: { syllables: string[]; stress: number; size?: "s" | "m" | "l"; /** Change this value to run the beat once. */ play?: number }) {
  return (
    <span className={`${s.beats} ${s[size]}`} data-play={play ? "" : undefined}>
      {syllables.map((x, i) => <span key={`${i}-${play ?? 0}`} className={`${s.beat} ${i === stress ? s.strong : ""}`} style={{ animationDelay: `${i * 0.17}s` }}><span className={s.dot} aria-hidden="true" /><span className={s.syl}>{x}</span></span>)}
      <span className="sr">. The strong beat is “{syllables[stress]}”.</span>
    </span>
  );
}
/** Only the dots, for filters and headings. */
export function BeatDots({ pattern }: { pattern: string }) {
  return <span className={s.dots} role="img" aria-label={`${pattern.length} beats, strong beat number ${pattern.indexOf("O") + 1}`}>{[...pattern].map((c, i) => <span key={i} className={c === "O" ? s.big : s.tiny} />)}</span>;
}
