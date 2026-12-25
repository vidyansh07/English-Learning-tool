"use client";
/** The script with your facts in it: read it, hear it, repeat it, copy it. */
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Icon, IconButton, Notice, SaveButton, Segmented } from "@/components/ui";
import type { Blueprint } from "@/content/schema";
import { SLOT_INFO } from "@/content/slots";
import { speak, stopSpeaking } from "@/lib/speech/tts";
import { useFacts } from "@/lib/useFacts";
import { useSettings, useStore } from "@/store/store";
import { isWritten } from "./journey";
import { readScript } from "./script";
import s from "./blueprints.module.css";

type Mode = "listen" | "slow" | "repeat";
export function ScriptReader({ blueprint: b }: { blueprint: Blueprint }) {
  const profile = useFacts(), { rate, noAudio } = useSettings(), mine = useStore((st) => st.scripts[b.id]?.text.trim());
  const [version, setVersion] = useState<"mine" | "model">("mine");
  const own = Boolean(mine) && version === "mine";
  const script = useMemo(() => readScript(own ? mine! : b.script, b.powerWords, profile), [own, mine, b, profile]);
  const lines = useMemo(() => script.paragraphs.flat(), [script]);
  const [mode, setMode] = useState<Mode | null>(null), [at, setAt] = useState(-1), [yourTurn, setYourTurn] = useState(false), [silent, setSilent] = useState(false), [copied, setCopied] = useState<"yes" | "no" | null>(null);
  const run = useRef(0), box = useRef<HTMLDivElement>(null);
  const samples = own ? [] : script.slots.filter((x) => !profile[x]?.trim());

  const stop = () => { run.current++; stopSpeaking(); setMode(null); setAt(-1); setYourTurn(false); };
  useEffect(() => () => { run.current++; stopSpeaking(); }, []);
  useEffect(() => { if (!copied) return; const t = setTimeout(() => setCopied(null), 2200); return () => clearTimeout(t); }, [copied]);
  useEffect(() => { if (at >= 0) box.current?.querySelector(`[data-line="${at}"]`)?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, [at]);

  const play = async (m: Mode, from = 0, only = false) => {
    stop();
    const me = run.current;
    setMode(m); setSilent(false);
    const speed = m === "slow" ? Math.max(0.5, rate * 0.65) : rate;
    for (let i = from; i < (only ? from + 1 : lines.length); i++) {
      setAt(i);
      const r = await speak(lines[i]!.text, { rate: speed });
      if (me !== run.current) return;
      if (r === "unavailable") { stop(); setSilent(true); return; }
      if (m === "repeat") {
        // Give the learner a little longer than the voice needed.
        setYourTurn(true);
        await new Promise((f) => setTimeout(f, 1300 + (lines[i]!.text.length * 85) / speed));
        if (me !== run.current) return;
        setYourTurn(false);
      } else await new Promise((f) => setTimeout(f, 140));
      if (me !== run.current) return;
    }
    stop();
  };
  const copy = async () => { try { await navigator.clipboard.writeText(script.text); setCopied("yes"); } catch { setCopied("no"); } };
  const control = (m: Mode, label: string, icon: string) => <button type="button" className={s.control} aria-pressed={mode === m} onClick={() => (mode === m ? stop() : void play(m))}><Icon name={mode === m ? "stop" : icon} size={20} />{mode === m ? "Stop" : label}</button>;

  let n = -1;
  return (
    <section className={s.script} aria-labelledby="script-title">
      <div className={s.scriptHead}><h2 id="script-title">{isWritten(b) ? "What to write" : "What to say"}</h2><span><IconButton name="copy" label="Copy the text" onClick={() => void copy()} /><SaveButton id={b.id} what="this blueprint" /></span></div>
      <p className="sr" aria-live="polite">{copied === "yes" ? "Copied" : ""}</p>
      {copied && <p className={s.copied} aria-hidden={copied === "yes"}>{copied === "yes" ? "Copied. Paste it into your notes." : "Your browser did not allow copying. Select the text instead."}</p>}
      {mine && <Segmented label="Version" value={version} options={[{ value: "mine", label: "Your version" }, { value: "model", label: "Model script" }]} onChange={(v) => { stop(); setVersion(v); }} />}
      <div ref={box} className={s.text} data-playing={mode !== null}>
        {script.paragraphs.map((p, k) => <p key={k}>{p.map((line) => { const i = ++n; return (
          <span key={i} data-line={i} className={s.sentence} data-now={i === at || undefined} onClick={noAudio ? undefined : () => { if (!window.getSelection()?.toString()) void play("listen", i, true); }}>
            {line.pieces.map((x, j) => (x.slot ? <span key={j} className={s.fact} data-sample={!profile[x.slot]?.trim() || undefined}>{x.text}</span> : x.power ? <mark key={j} className={s.power}>{x.text}</mark> : x.text))}
          </span>
        ); })}</p>)}
      </div>
      <p className={s.turn} role="status">{yourTurn ? "Your turn. Say it now." : mode === "repeat" ? "Listen first." : ""}</p>
      {!noAudio && <div className={s.controls} role="group" aria-label="Hear it">{control("listen", "Listen", "volume")}{control("slow", "Slowly", "turtle")}{control("repeat", "Repeat after me", "mic")}</div>}
      {silent && <Notice colour="reef" icon="volume">This device has no English voice. Read the script aloud yourself, or add a voice in your phone&apos;s speech settings.</Notice>}
      <ul className={s.key}>
        <li><mark className={s.power}>Purple</mark> Power words. Keep them.</li>
        {!own && script.slots.length > 0 && <li><span className={s.fact}>Yellow</span> {samples.length ? <>Facts. {samples.length === script.slots.length ? "These are samples." : `Still samples: ${samples.map((x) => SLOT_INFO[x].label.toLowerCase()).join(", ")}.`} <Link href="/my-story">Add your own story</Link></> : "Your own facts."}</li>}
      </ul>
      <Link href="/my-story?tab=scripts" className={s.edit}><Icon name="pen" size={18} />{mine ? "Edit your version" : "Write your own version"}</Link>
    </section>
  );
}
