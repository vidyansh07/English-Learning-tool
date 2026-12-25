"use client";
import { CoachSays } from "@/components/art/CoachSays";
import { Button, Icon, Notice, Segmented, tone } from "@/components/ui";
import type { ExamTask } from "@/content/schema";
import { useSettings, useStore } from "@/store/store";
import { minutesFor, PARTS, questionCount, totalQuestions, type Version } from "./plan";
import { History } from "./History";
import type { SavedRun } from "./saved-run";
import s from "./exam.module.css";

export function ExamHome({ tasks, version, setVersion, canTalk, open, onResume, onForget, onStart, onWritten }: { /** A test that was started and not finished. */ open: SavedRun | null; onResume: (run: SavedRun) => void; onForget: () => void; tasks: ExamTask[]; version: Version; setVersion: (v: Version) => void; canTalk: boolean; onStart: () => void; onWritten: () => void }) {
  const exams = useStore((st) => st.exams), { timers, noMic } = useSettings();
  return (
    <div className="stack-l">
      <CoachSays coach="roo" mood="happy" size={104}><strong className={s.lead}>Five parts, one honest score</strong><p>I ask, you answer once, and we move on. You get no feedback until the end, just like in a real meeting.</p></CoachSays>
      {open && <section className={s.open}>
        <h2>Your test is waiting</h2>
        <p>You answered {open.answers.length} of {open.test.length} questions{open.written && " in writing"}. Next comes part {open.test[open.answers.length]!.part}: {PARTS[open.test[open.answers.length]!.part - 1]!.title.toLowerCase()}.</p>
        <div className="row-wrap"><Button colour="gum" icon="play" disabled={!open.written && !canTalk} onClick={() => onResume(open)}>Continue your test</Button><Button colour="plain" onClick={onForget}>Delete these answers</Button></div>
        {!open.written && !canTalk && <p className="small">This is a spoken test. To continue, you need the microphone and a browser that turns speech into text.</p>}
      </section>}
      <section className="stack">
        <h2>{open ? "Or start a new test" : "How much time do you have?"}</h2>
        <Segmented label="Test length" value={version} onChange={setVersion} options={(["short", "full"] as const).map((v) => ({ value: v, label: `${v === "full" ? "Full" : "Short"}, ${minutesFor(tasks, v)} minutes` }))} />
        <p className="muted small">{version === "full" ? `${totalQuestions("full")} questions. Best for a score you can compare from month to month.` : `${totalQuestions("short")} questions, one from each part. Good for a busy day.`}</p>
        <ol className={s.parts}>{PARTS.map((p) => { const n = questionCount(version, p.n); return <li key={p.n} style={tone(p.colour)}><span className={s.number}>{p.n}</span><div className="grow"><h3>{p.title}</h3><p className="muted">{p.line}</p></div><span className="muted small num">{n === 1 ? "1 question" : `${n} questions`}</span></li>; })}</ol>
        {canTalk ? <Button size="big" wide icon="mic" onClick={onStart}>Check my microphone</Button> : <>
          <Notice icon="pen">{noMic ? "The microphone is off in Settings. Turn it on for a speaking score, or take the written version now." : "This browser cannot turn speech into text. Open Kooka in Chrome, Edge or Safari, or take the written version now."}</Notice>
          <Button size="big" wide icon="pen" onClick={onWritten}>Start the written version</Button></>}
        {canTalk && <Button colour="plain" icon="pen" onClick={onWritten}>Take the written version instead</Button>}
      </section>
      <History exams={exams} />
      <section className={s.rules}>
        <h2>Good to know</h2>
        <ul>
          <li><Icon name="clock" />{timers ? "You get time to think, then time to speak. The microphone stops by itself." : "Timers are off in your settings, so nothing will stop you. Speak for about a minute."}</li>
          <li><Icon name="pause" />You can rest between parts. You cannot repeat a question.</li>
          <li><Icon name="info" />This is Kooka's own practice test. It is not an official exam, and it does not give you a certificate.</li>
          <li><Icon name="wave" />Scores are estimates from the text your browser hears. Use them to follow your own progress.</li>
        </ul>
      </section>
    </div>
  );
}
