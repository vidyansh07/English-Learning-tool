import Link from "next/link";
import type { CSSProperties } from "react";
import { Animal } from "@/components/art/Animal";
import s from "./words.module.css";

/** Weak to strong as a staircase. The coach stands on the word you are reading. */
export function Stairs({ steps, current, links }: { steps: string[]; current: string; links: Record<string, string> }) {
  const n = steps.length, narrow = n > 3 ? 52 : 58;
  const top = [...steps].reverse();
  return (
    <div className="stack-s">
      <ol className={s.stairs} reversed style={{ "--room": top[0] === current ? "56px" : "6px" } as CSSProperties}>
        {top.map((word, i) => {
          const here = word === current;
          return (
            <li key={word} className={`${s.step} ${here ? s.now : ""}`} style={{ "--w": `${narrow + ((100 - narrow) / (n - 1)) * i}%`, "--size": `${1.5 - i * (n > 3 ? 0.12 : 0.17)}rem` } as CSSProperties} aria-current={here || undefined}>
              {here && <span className={s.climber}><Animal name="platypus" mood="happy" size={52} /></span>}
              {!here && links[word] ? <Link href={links[word]}>{word}</Link> : word}
            </li>
          );
        })}
      </ol>
      <p className={s.ends}><span>Bottom step: weakest</span><span>Top step: strongest</span></p>
    </div>
  );
}
