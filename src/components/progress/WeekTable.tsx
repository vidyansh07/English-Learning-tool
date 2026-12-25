import { Icon } from "@/components/ui";
import type { Week } from "./facts";
import { count, percent, plural } from "./numbers";
import { Head } from "./Head";
import s from "./progress.module.css";

export function WeekTable({ mine, before }: { mine: Week; before: Week }) {
  const acc = (w: Week) => (w.items ? w.right / w.items : null), more = mine.minutes - before.minutes;
  const rows: { name: string; now: number | null; was: number | null; show: (n: number) => string }[] = [
    { name: "Days", now: mine.days, was: before.days, show: String }, { name: "Minutes", now: mine.minutes, was: before.minutes, show: count }, { name: "Questions", now: mine.items, was: before.items, show: count },
    { name: "Right answers", now: acc(mine), was: acc(before), show: percent }, { name: "Talks", now: mine.talks, was: before.talks, show: String }, { name: "XP", now: mine.xp, was: before.xp, show: count },
  ];
  return (
    <>
      <Head title={!mine.minutes ? "A quiet week so far" : !before.minutes ? `${plural(mine.minutes, "minute")} this week` : more > 0 ? `${plural(more, "minute")} more than the week before` : more < 0 ? `${plural(-more, "minute")} less than the week before` : "The same as the week before"}>{!mine.minutes ? "One round today changes that." : more >= 0 ? "Small and often beats long and rare." : "No drama. One extra round a day brings it back."}</Head>
      <table className={s.week}>
        <thead><tr><td /><th scope="col">Last 7 days</th><th scope="col">Before</th><th scope="col"><span className="sr">Change</span></th></tr></thead>
        <tbody>{rows.map((r) => { const way = r.now === null || r.was === null || r.now === r.was ? "same" : r.now > r.was ? "up" : "down"; return <tr key={r.name}><th scope="row">{r.name}</th><td><strong>{r.now === null ? "–" : r.show(r.now)}</strong></td><td className="muted">{r.was === null ? "–" : r.show(r.was)}</td><td data-way={way}>{way === "same" ? <span className="sr">same</span> : <><Icon name="down" size={18} /><span className="sr">{way}</span></>}</td></tr>; })}</tbody>
      </table>
    </>
  );
}
