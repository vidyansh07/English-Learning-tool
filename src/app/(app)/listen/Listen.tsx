"use client";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useKeys } from "@/components/games/quick/hooks";
import { PackWait } from "@/components/games/quick/parts";
import { usePacks } from "@/components/games/quick/usePacks";
import { Icon, LinkButton, Notice, Segmented, Skeleton, Toggle } from "@/components/ui";
import { snapshot, useReady, useSettings, useStore } from "@/store/store";
import { canStayAwake } from "./keep-awake";
import { LISTEN_PACKS, listenSets, pickLines, type Length, type Line, type ListenLib, type ListenSet } from "./sets";
import { PlayerPanel } from "./PlayerPanel";
import { usePlayer } from "./usePlayer";
import s from "./listen.module.css";

const GAPS = { short: 1.1, normal: 1.6, long: 2.4 };
type Gap = keyof typeof GAPS;

export function Listen() {
  const ready = useReady(), { lib, error, retry } = usePacks(LISTEN_PACKS), ask = useSearchParams().get("set");
  const saved = useStore((st) => st.saved), mistakes = useStore((st) => st.mistakes);
  const sets = useMemo(() => (lib && ready ? listenSets(lib as ListenLib, { ...snapshot(useStore.getState()), saved, mistakes }) : null), [lib, ready, saved, mistakes]);
  if (!sets) return error ? <PackWait error retry={retry} /> : <Skeleton h={520} />;
  return <Room sets={sets} first={sets.find((x) => x.id === ask && x.lines.length)?.id ?? "intro"} />;
}

function Room({ sets, first }: { sets: ListenSet[]; first: string }) {
  const { hindi: hindiOn, noAudio } = useSettings();
  const [id, setId] = useState(first), [length, setLength] = useState<Length>("10"), [gap, setGap] = useState<Gap>("normal"), [slow, setSlow] = useState(true), [hindi, setHindi] = useState(hindiOn), [sleep, setSleep] = useState<"0" | "5" | "10" | "20" | "30">("0");
  const set = sets.find((x) => x.id === id) ?? sets[0]!;
  const [lines, setLines] = useState<Line[]>([]);
  const player = usePlayer(lines, { gap: GAPS[gap], slowAgain: slow, loop: length === "loop", sleep: Number(sleep), silent: noAudio, setTitle: set.title }), { reset } = player;
  // A new set or length deals new lines. Saving a line while it plays must not change the list under it.
  useEffect(() => { setLines(pickLines(set, length)); reset(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [id, length, reset]);
  useKeys(true, (e) => {
    if ((e.target as HTMLElement | null)?.closest("button, a, [role=switch]") && e.key === " ") return;
    const f = { " ": player.playing ? player.pause : player.play, ArrowRight: player.next, ArrowLeft: player.previous }[e.key];
    if (f && !e.repeat) { e.preventDefault(); f(); }
  });

  return (
    <div className={s.room}>
      <div className={s.left}>
        {lines.length > 0 && <PlayerPanel player={player} title={set.title} lines={lines} loop={length === "loop"} hindi={hindi} sleep={Number(sleep)} />}
        {(noAudio || player.noVoice) && <Notice icon="volume">{noAudio ? "Sound is off in your settings. The lines still run, so you can read along." : "This device has no English voice for the browser, so the lines run without sound. Read them aloud in the gap."} {noAudio && <LinkButton href="/settings" colour="plain" size="small">Open settings</LinkButton>}</Notice>}
      </div>
      <div className={s.right}>
        <section>
          <h2 className={s.h}>Choose a set</h2>
          <ul className={s.sets}>{sets.map((x) => <li key={x.id}><button type="button" aria-pressed={x.id === id} disabled={!x.lines.length} onClick={() => setId(x.id)}><span className="grow"><strong>{x.title}</strong><span>{x.lines.length ? x.about : x.empty}</span></span>{x.id === id ? <span className={s.live}><Icon name={player.playing ? "volume" : "check"} size={18} /></span> : <span className={`${s.count} num`}>{x.lines.length}<span className="sr"> lines</span></span>}</button></li>)}</ul>
        </section>
        <section className={s.options}>
          <h2 className={s.h}>How it plays</h2>
          <Pick label="How many lines"><Segmented label="How many lines" value={length} onChange={setLength} options={[{ value: "10", label: "10" }, { value: "20", label: "20" }, { value: "loop", label: "Until I stop" }]} /></Pick>
          <Pick label="Time for you to speak"><Segmented label="Time for you to speak" value={gap} onChange={setGap} options={[{ value: "short", label: "Short" }, { value: "normal", label: "Normal" }, { value: "long", label: "Long" }]} /></Pick>
          <Pick label="Sleep timer"><Segmented label="Sleep timer" value={sleep} onChange={setSleep} options={[{ value: "0", label: "Off" }, { value: "5", label: "5 min" }, { value: "10", label: "10" }, { value: "20", label: "20" }, { value: "30", label: "30" }]} /></Pick>
          <Toggle label="Slower the second time" on={slow} onChange={setSlow} />
          <Toggle label="Hindi on the screen" on={hindi} onChange={setHindi} />
        </section>
        <Notice colour="reef" icon="info"><strong>Keep the screen on.</strong> {canStayAwake() ? "Kooka stops your screen from going dark while it plays. " : "This browser cannot keep the screen on for you. "}If you lock the phone, most phones stop the voice. After that, press play again.</Notice>
      </div>
    </div>
  );
}
const Pick = ({ label, children }: { label: string; children: React.ReactNode }) => <div className="stack-s"><h3 className={s.label}>{label}</h3>{children}</div>;
