import Link from "next/link";
import { Icon } from "@/components/ui";
import type { Game } from "@/engine/games";
import { percent, plural } from "@/components/progress/numbers";
import { GameArt } from "./GameArt";
import type { GameRecord } from "./records";
import s from "./play.module.css";

export const recordLine = (r: GameRecord) => (r.best !== undefined ? `Your best: ${r.best}` : r.right !== undefined ? `${percent(r.right)} right so far` : r.days ? `Played on ${plural(r.days, "day")}` : "Not played yet");
export function Tile({ game: g, record, phone, desk }: { game: Game; record: GameRecord; /** Columns of 2 on a phone and of 12 on a laptop. */ phone: number; desk: number }) {
  const played = record.days > 0 || record.best !== undefined;
  return (
    <li className={s.tile} data-wide={phone === 2 || undefined} data-desk={desk >= 5 ? "wide" : undefined} style={{ "--p": phone, "--d": desk } as React.CSSProperties}>
      <Link href={`/play/${g.id}`}>
        <GameArt id={g.id} />
        <span className={s.tileText}>
          <strong>{g.title}</strong>
          <span className={s.blurb}>{g.blurb}</span>
          <span className={s.meta}><span className="num">{g.minutes} min</span>{g.mic && <span title="Uses your voice"><Icon name="mic" size={17} /><span className="sr">, uses your voice</span></span>}{g.audio && <span title="Sound on"><Icon name="volume" size={17} /><span className="sr">, needs sound</span></span>}{played && <span className={s.record}>{recordLine(record)}</span>}</span>
        </span>
      </Link>
    </li>
  );
}
