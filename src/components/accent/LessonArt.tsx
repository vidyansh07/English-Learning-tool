"use client";
/** Pictures for lessons that are not about the mouth: melody lines, beats, joined words. */
import { Icon } from "@/components/ui";
import { speak } from "@/lib/speech/tts";
import { Beats } from "./Beats";
import { BEATS, FLOWS, TUNES, type Flow, type Tune } from "./lesson-art";
import { MouthFigures } from "./MouthFigures";
import s from "./lesson-art.module.css";

export function LessonArt({ id }: { id: string }) {
  const tunes = TUNES[id], beats = BEATS[id], flows = FLOWS[id];
  if (tunes) return <div className="stack">{tunes.map((t) => <button key={t.say} type="button" className={s.panel} onClick={() => void speak(t.say)} aria-label={`Hear it: ${t.say} ${t.note}`}><TuneLine tune={t} /><Note text={t.note} /></button>)}</div>;
  if (beats) return <div className={beats.length > 1 ? s.two : undefined}>{beats.map((b) => <button key={b.say} type="button" className={s.panel} onClick={() => void speak(b.say)}><Beats syllables={b.syllables} stress={b.stress} size={b.syllables.length > 3 || beats.length > 1 ? "m" : "l"} /><Note text={b.note} /></button>)}</div>;
  if (flows) return <div className={flows.length > 1 ? s.two : undefined}>{flows.map((f) => <button key={f.say} type="button" className={s.panel} onClick={() => void speak(f.say)} aria-label={`Hear it: ${f.say} ${f.note}`}><FlowLine flow={f} /><Note text={f.note} /></button>)}</div>;
  return <MouthFigures id={id} />;
}
/** Parts of one word sit close together; separate words keep a space. */
function FlowLine({ flow }: { flow: Flow }) {
  return <span className={`${s.flow} ${flow.say.includes(" ") ? "" : s.oneWord}`}>{flow.parts.map((p, i) => p.k === "pause" ? <span key={i} className={s.pause} /> : p.k === "join" ? <span key={i} className={s.join}><svg viewBox="0 0 40 16" width="40" height="16"><path d="M3 3 Q 20 18 37 3" /></svg>{p.t}</span> : <span key={i} className={p.k ? s[p.k] : undefined}>{p.t}</span>)}</span>;
}
const Note = ({ text }: { text: string }) => <span className={s.note}><Icon name="volume" size={20} />{text}</span>;

function TuneLine({ tune }: { tune: Tune }) {
  const w = 340 / tune.words.length, y = (v: number) => 92 - v * 74;
  const pts = tune.line.flatMap(([a, b], i) => [[14 + i * w, y(a)], [14 + (i + 0.82) * w, y(b)]] as const);
  const d = pts.map(([px, py], i) => (i === 0 ? `M${px} ${py}` : (() => { const [qx, qy] = pts[i - 1]!, m = (qx + px) / 2; return `C ${m} ${qy} ${m} ${py} ${px} ${py}`; })())).join(" ");
  const [ex, ey] = pts.at(-1)!;
  return (
    <svg viewBox="0 0 360 132" className={s.tune} aria-hidden="true">
      <path d="M8 96 H352" className={s.floor} />
      <path d={d} className={s.voice} /><circle cx={ex} cy={ey} r="8" className={s.end} />
      {tune.words.map((t, i) => <text key={t} x={14 + (i + 0.41) * w} y="122" textAnchor="middle" className={i === tune.words.length - 1 ? s.last : s.lyric}>{t}</text>)}
    </svg>
  );
}
