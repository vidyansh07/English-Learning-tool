"use client";
/** What a stop is about, and the button that starts it. A locked stop says which one opens it. */
import { percent } from "@/components/progress/numbers";
import { Button, Chip, Icon, IconButton, LinkButton, Notice, Sheet, Stars, tone } from "@/components/ui";
import { lessonById, lessonStatus } from "@/engine/curriculum";
import type { State } from "@/store/state";
import { useSettings } from "@/store/store";
import { KIND } from "./UnitLand";
import s from "./path.module.css";

interface Props { id: string | null; lessons: State["lessons"]; onClose: () => void; onPick: (id: string) => void }
export function StopSheet({ id, lessons, onClose, onPick }: Props) {
  const title = id ? lessonById(id)?.title : undefined;
  return <Sheet open={Boolean(title)} onClose={onClose} label={title ?? "Stop"}>{id && <About key={id} id={id} lessons={lessons} onClose={onClose} onPick={onPick} />}</Sheet>;
}

function About({ id, lessons, onClose, onPick }: Props & { id: string }) {
  const l = lessonById(id)!, { noMic } = useSettings(), kind = KIND[l.kind], boss = l.kind === "boss", mine = lessons[id], locked = lessonStatus(lessons, id) === "locked";
  const before = l.unit.lessons.slice(0, l.unit.lessons.findIndex((x) => x.id === id)).filter((x) => !(x.id in lessons)), first = before[0];
  return (
    <div className="stack" style={tone(l.unit.colour)}>
      <div className={s.sheetTop} data-boss={boss || undefined}><span className={s.stone}><Icon name={kind.icon} size={34} /></span><IconButton name="x" label="Close" onClick={onClose} /></div>
      <div className="stack-s"><h2>{l.title}</h2><p>{/[.?!"]$/.test(l.line) ? l.line : `${l.line}.`}</p></div>
      <div className="row-wrap"><Chip colour={boss ? "bottlebrush" : l.unit.colour}>{kind.label}</Chip><Chip icon="clock">About {kind.minutes} min</Chip>{kind.voice && <Chip icon="mic">Uses your voice</Chip>}</div>
      {mine && <div className="row"><Stars n={mine.stars} size={28} /><span className="muted">Best score {percent(mine.best)}. {mine.stars < 3 ? "Get 95% for three stars." : "All three stars are yours."}</span></div>}
      {locked && first ? <>
        <Notice colour="wattle" icon="lock">{before.length === 1 ? <>Finish &ldquo;{first.title}&rdquo; first. It opens this stop.</> : <>Stops open one after another. Finish {before.length} more first, starting with &ldquo;{first.title}&rdquo;.</>}</Notice>
        <Button size="big" wide onClick={() => onPick(first.id)}>Go to &ldquo;{first.title}&rdquo;</Button>
      </> : <>
        {kind.voice && noMic && <Notice colour="reef" icon="mic">Speaking is off in your settings. You can still do this stop without your voice.</Notice>}
        <LinkButton href={`/lesson/${id}`} size="big" wide colour={boss ? "bottlebrush" : undefined}>{mine ? "Play again" : boss ? "Face the boss" : "Start"}</LinkButton>
      </>}
    </div>
  );
}
