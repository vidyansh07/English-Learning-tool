"use client";
import { useMemo, useState } from "react";
import { Button, Card, Empty, Icon, IconButton, Sheet } from "@/components/ui";
import { Scorecard } from "@/components/talk/Scorecard";
import type { Talk } from "@/store/state";
import { useNow, useStore } from "@/store/store";
import { Trend } from "./Trend";
import { dayName, focusLine, gameName, reportOf } from "./talks";
import s from "./talk-home.module.css";

export function LastTalks() {
  const talks = useStore((st) => st.talks), attempts = useStore((st) => st.attempts), now = useNow();
  const [more, setMore] = useState(false), [open, setOpen] = useState<Talk | null>(null);
  const list = [...talks].reverse().slice(0, more ? 20 : 4), report = useMemo(() => open && reportOf(open), [open]);
  if (!talks.length) return <><h2 className={s.head}>Your talks</h2><Card><Empty title="Your first talk will land here">You will see the score, your words, and the one thing to fix next. After three talks, you will see a trend.</Empty></Card></>;
  return (
    <>
      <h2 className={s.head}>Your last talks</h2>
      <div className={s.past}>
        <Card className={s.log}>
          <ul>{list.map((t) => (
            <li key={t.id}><button type="button" className={s.talk} onClick={() => setOpen(t)}>
              <span className={s.score} data-tone={t.overall >= 70 ? "high" : t.overall >= 50 ? "mid" : "low"}>{t.overall}<span className="sr"> out of 100.</span></span>
              <span className="grow"><strong className={s.name}>{t.title}</strong><span className="muted small">{dayName(t.at, now)}, {gameName(t.game)}</span><span className={s.focus}><Icon name="target" size={16} />{focusLine(t, attempts)}</span></span>
              <Icon name="chevron" className={s.chev} />
            </button></li>
          ))}</ul>
          {!more && talks.length > 4 && <div><Button colour="plain" size="small" onClick={() => setMore(true)}>Show older talks</Button></div>}
        </Card>
        {talks.length >= 3 ? <Trend talks={talks} now={now} /> : <p className="muted">{3 - talks.length === 1 ? "One more talk" : "Two more talks"} and your trend appears here: pace, fillers and score.</p>}
      </div>
      <Sheet open={Boolean(open)} onClose={() => setOpen(null)} label="Talk details">
        {open && report && <div className="stack">
          <div className="between" style={{ alignItems: "flex-start" }}><div><h2>{open.title}</h2><p className="muted">{dayName(open.at, now)}, {gameName(open.game)}, {open.seconds} seconds</p></div><IconButton name="x" label="Close" onClick={() => setOpen(null)} /></div>
          <Scorecard report={report} spoken={{ text: open.text, seconds: open.seconds, typed: open.wpm === 0 }} task={open.title} checked={open.ai} />
        </div>}
      </Sheet>
    </>
  );
}
