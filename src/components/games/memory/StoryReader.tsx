"use client";
/** A story you can read, hear part by part, or hear with the text hidden. Tap a marked word for its meaning. */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Icon, Notice } from "@/components/ui";
import type { Story } from "@/content/schema";
import { useSettings } from "@/store/store";
import m from "./story.module.css";
import { useSay, type Say } from "./useSay";

type Piece = { text: string; vocab?: number };
/** Marks the first use of each vocabulary word. */
function pieces(story: Pick<Story, "paragraphs" | "vocab">): Piece[][] {
  const seen = new Set<number>();
  return story.paragraphs.map((p) => {
    const found = story.vocab.flatMap((v, i) => { if (seen.has(i)) return []; const at = p.toLowerCase().indexOf(v.word.toLowerCase()); return at < 0 ? [] : [{ at, i, len: v.word.length }]; }).sort((a, b) => a.at - b.at);
    const out: Piece[] = [];
    let from = 0;
    for (const f of found) { if (f.at < from) continue; seen.add(f.i); out.push({ text: p.slice(from, f.at) }, { text: p.slice(f.at, f.at + f.len), vocab: f.i }); from = f.at + f.len; }
    return [...out, { text: p.slice(from) }];
  });
}

export function useStoryVoice(story: Pick<Story, "paragraphs">) {
  const say = useSay();
  const [heard, setHeard] = useState(false), [slow, setSlow] = useState(false), { rate } = useSettings();
  const play = async (from = 0, slower = slow) => { if (await say.play(story.paragraphs, from, slower ? Math.max(0.55, rate * 0.75) : undefined)) setHeard(true); };
  return { say, heard, slow, play, toggleSlow: () => { const s = !slow; setSlow(s); if (say.at >= 0) void play(say.at, s); } };
}
export type StoryVoice = ReturnType<typeof useStoryVoice>;

export function StoryReader({ story, voice: { say, play, slow, toggleSlow }, extra }: { story: Pick<Story, "paragraphs" | "vocab">; voice: StoryVoice; /** Beside the controls, e.g. the next step. */ extra?: ReactNode }) {
  const { noAudio } = useSettings();
  const parts = useMemo(() => pieces(story), [story]);
  const [open, setOpen] = useState<number | null>(null), [hidden, setHidden] = useState(false);
  const box = useRef<HTMLDivElement>(null), on = say.at >= 0;
  useEffect(() => { if (say.at > 0) box.current?.children[say.at]?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, [say.at]);
  return (
    <>
      <div role="status">{say.failed && <Notice>This device could not play the voice. Read the story aloud yourself: that is good practice too.</Notice>}</div>
      <div className={`${m.story} ${on ? m.playing : ""}`} ref={box}>
        {parts.map((p, i) => (
          <div key={i} className={m.part} data-now={say.at === i || undefined}>
            {hidden ? <div className={m.bars} role="img" aria-label={`Part ${i + 1}, text hidden`}>{Array.from({ length: Math.ceil(story.paragraphs[i]!.length / 46) }, (_, k) => <i key={k} style={{ width: `${72 + ((k * 37 + i * 13) % 28)}%` }} />)}</div>
              : <p>{p.map((x, k) => x.vocab === undefined ? x.text : <button key={k} type="button" className={m.vocab} aria-expanded={open === x.vocab} onClick={() => setOpen(open === x.vocab ? null : x.vocab!)}>{x.text}</button>)}</p>}
            {!hidden && open !== null && p.some((x) => x.vocab === open) && <Meaning word={story.vocab[open]!} say={say} />}
          </div>
        ))}
      </div>
      <div className={m.controls}>
        {!noAudio && <>
          <button type="button" className={m.play} onClick={() => (on ? say.stop() : void play(0))}><Icon name={on ? "stop" : "play"} size={24} />{on ? "Stop" : "Play story"}</button>
          <button type="button" className={m.tool} aria-pressed={slow} onClick={toggleSlow}><Icon name="turtle" />Slower</button>
          <button type="button" className={m.tool} aria-pressed={hidden} onClick={() => setHidden(!hidden)}><Icon name="headphones" />{hidden ? "Show text" : "Hide text"}</button>
        </>}
        {extra}
      </div>
    </>
  );
}

function Meaning({ word, say }: { word: Story["vocab"][number]; say: Say }) {
  return <div className={m.meaning} role="status"><button type="button" className={m.hear} aria-label={`Listen: ${word.word}`} onClick={() => void say.play([word.word])}><Icon name="volume" size={20} /></button><span><strong>{word.word}</strong> {word.meaning}</span></div>;
}
