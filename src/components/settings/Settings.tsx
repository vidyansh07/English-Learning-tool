"use client";
/** Settings, with a board on top that says what is on and what still needs you. */
import { useEffect } from "react";
import { Icon, Skeleton } from "@/components/ui";
import { useAi } from "@/lib/ai";
import { useVoices } from "@/lib/speech/tts";
import { useSync, type SyncState } from "@/lib/sync";
import { useReady, useSettings, useStore } from "@/store/store";
import { AiSettings } from "./AiSettings";
import { DataSettings } from "./DataSettings";
import { Install } from "./Install";
import { Practice } from "./Practice";
import { Reminder } from "./Reminder";
import { SyncSettings } from "./SyncSettings";
import { isAussie, Voice, VOICE_WAIT, voiceName } from "./Voice";
import s from "./settings.module.css";

const SYNC: Record<SyncState, string> = { off: "This device only", "signed-out": "Signed out", syncing: "Syncing", synced: "On", offline: "Waits for internet", error: "Needs a look", "other-account": "Needs a decision" };
export function Settings() {
  const ready = useReady(), settings = useSettings(), voices = useVoices(), ai = useAi(), sync = useSync((x) => x.state), damaged = useStore((x) => x.damaged), age = useStore((x) => x.lineage);
  const voice = voices.find((v) => v.voiceURI === settings.voice) ?? voices[0];
  // The parts appear after saved progress has loaded, too late for the browser's own jump to #ai or #sync.
  // The voice part can still grow a moment later, so jump once more unless the learner has started to move.
  useEffect(() => {
    if (!ready || !location.hash) return;
    let moved = false;
    const go = () => { if (!moved) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView({ block: "start" }); }, stop = () => { moved = true; };
    const events = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    events.forEach((e) => window.addEventListener(e, stop, { passive: true }));
    const frame = requestAnimationFrame(go), again = setTimeout(go, VOICE_WAIT + 100);
    return () => { cancelAnimationFrame(frame); clearTimeout(again); events.forEach((e) => window.removeEventListener(e, stop)); };
  }, [ready]);
  const board = [
    { id: "practice", icon: "clock", name: "Practice", state: `${settings.dailyMinutes} min a day`, good: true },
    { id: "voice", icon: "volume", name: "Voice", state: !voice ? "None found" : isAussie(voice) ? voiceName(voice) : "Not Australian", good: Boolean(voice && isAussie(voice)) },
    { id: "ai", icon: "sparkle", name: "AI coach", state: ai.ready ? "On" : ai.checking ? "Checking" : ai.status?.configured ? "Locked" : "Off", good: ai.ready },
    { id: "sync", icon: "cloud", name: "Sync", state: SYNC[sync], good: sync === "synced" || sync === "syncing" },
    { id: "reminder", icon: "bolt", name: "Reminder", state: "Daily, in your calendar" },
    { id: "data", icon: "layers", name: "Your data", state: damaged ? "Needs a look" : "Backup and reset", good: damaged ? false : undefined },
  ];
  return (
    <div className={s.page}>
      <div className={s.top}>
        <h1>Settings</h1>
        <nav aria-label="Settings"><ul className={s.board}>{board.map((b) => <li key={b.id}><a href={`#${b.id}`}><Icon name={b.icon} size={24} /><span><strong>{b.name}</strong><span data-good={b.good}>{ready ? b.state : " "}</span></span></a></li>)}</ul></nav>
      </div>
      {ready ? <div className={s.parts}><Practice /><Voice voices={voices} /><AiSettings key={age} ai={ai} /><SyncSettings /><Reminder /><Install /><DataSettings /></div> : <div className={s.parts} aria-busy="true"><Skeleton h={420} /><Skeleton h={300} /></div>}
    </div>
  );
}
