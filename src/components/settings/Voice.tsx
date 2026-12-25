"use client";
/** The voice that reads to you. Australian voices first; if there is none, how to add one on this device. */
import { useEffect, useState } from "react";
import { Button, Icon, IconButton, Notice } from "@/components/ui";
import { canSpeak, speak, stopSpeaking } from "@/lib/speech/tts";
import { useSettings, useStore } from "@/store/store";
import { useDevice } from "./device";
import { Part, Steps } from "./Part";
import s from "./settings.module.css";

const TEST = "G'day. I'm the voice that reads to you. How does this speed sound?", FIRST = 4;
/** Browsers hand over their voices a moment after the page opens, so wait this long before saying there are none. */
export const VOICE_WAIT = 1500;
export const isAussie = (v: SpeechSynthesisVoice) => /^en[-_]au/i.test(v.lang);
/** "Microsoft Natasha Online (Natural) - English (Australia)" → "Natasha". */
export const voiceName = (v: SpeechSynthesisVoice) => v.name.replace(/\s*[-–]\s*English.*$/i, "").replace(/^(Microsoft|Google|Apple)\s+(?=\S)/i, "").replace(/\s*(Online|\(.*?\))/gi, "").trim() || v.name;
const PLACE: Record<string, string> = { au: "Australian", nz: "New Zealand", gb: "British", uk: "British", us: "American", in: "Indian", ie: "Irish", za: "South African", ca: "Canadian" };
const place = (v: SpeechSynthesisVoice) => PLACE[v.lang.slice(3, 5).toLowerCase()] ?? "English";
const pace = (r: number) => (r < 0.75 ? "Slow" : r < 0.93 ? "A little slow" : r <= 1.03 ? "Normal" : "Fast");

export function Voice({ voices }: { voices: SpeechSynthesisVoice[] }) {
  const v = useSettings(), set = useStore((st) => st.setSettings), device = useDevice(), [all, setAll] = useState(false), [playing, setPlaying] = useState<string | null>(null), [mute, setMute] = useState(false), [late, setLate] = useState(false);
  const chosen = voices.find((x) => x.voiceURI === v.voice) ?? voices[0], aussie = voices.filter(isAussie).length, top = Math.max(FIRST, Math.min(aussie, 6)), list = all ? voices : voices.slice(0, top), shown = chosen && !list.includes(chosen) ? [chosen, ...list] : list;
  useEffect(() => { const t = setTimeout(() => setLate(true), VOICE_WAIT); return () => { clearTimeout(t); stopSpeaking(); }; }, []);
  const play = async (id: string | null) => {
    if (playing) { stopSpeaking(); setPlaying(null); if (playing === (id ?? "test")) return; }
    setPlaying(id ?? "test"); setMute(false);
    const r = await speak(TEST, id ? { voice: id } : {});
    if (r === "unavailable") setMute(true);
    setPlaying((p) => (p === (id ?? "test") ? null : p));
  };
  return (
    <Part id="voice" title="Voice" intro="Your device reads the words, phrases and stories. The voices come from the device, so a phone and a laptop have different ones.">
      {voices.length > 0 && (
        <fieldset className={s.voices}>
          <legend className="sr">Choose a voice</legend>
          {shown.map((x) => <div key={x.voiceURI} className={s.voice} data-on={x === chosen || undefined}><label><input type="radio" name="voice" checked={x === chosen} onChange={() => set({ voice: x.voiceURI })} /><span><strong>{voiceName(x)}</strong><span className="small muted">{place(x)}</span></span></label><IconButton name={playing === x.voiceURI ? "stop" : "play"} label={playing === x.voiceURI ? "Stop" : `Hear ${voiceName(x)}, ${place(x)}`} onClick={() => void play(x.voiceURI)} /></div>)}
          {voices.length > top && <Button colour="plain" size="small" onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${voices.length} English voices`}</Button>}
        </fieldset>
      )}
      <div className={s.block}>
        <div className="between"><h3><label htmlFor="rate">Speed</label></h3><span className="muted num">{pace(v.rate)}</span></div>
        <div className={s.speed}><Icon name="turtle" size={26} /><input id="rate" type="range" min={0.6} max={1.2} step={0.05} value={v.rate} aria-valuetext={`${pace(v.rate)}, ${v.rate}`} onChange={(e) => set({ rate: Number(e.target.value) })} /><Icon name="bolt" size={24} /></div>
        <div><Button colour="quiet" icon={playing === "test" ? "stop" : "volume"} onClick={() => void play(null)} disabled={!canSpeak() && late}>{playing === "test" ? "Stop" : "Test this voice and speed"}</Button></div>
      </div>
      {mute && <Notice colour="bottlebrush" icon="volume">No sound came out. Check the volume and the silent switch, or choose another voice.</Notice>}
      {late && !aussie && <Notice colour="wattle" icon="info">{voices.length ? "This device has no Australian voice yet, so you hear the closest one. Adding one is free:" : "This browser has no voices. You can still read everything. To hear it, add a voice:"}</Notice>}
      {late && <Steps title={aussie ? "Get more Australian voices" : "How to add an Australian voice"} open={!aussie}>
        <VoiceSteps first={device} />
      </Steps>}
    </Part>
  );
}
const HOW = [
  { id: "android", name: "Android", steps: ["Open the phone's Settings and search for \"text-to-speech\".", "Choose Speech Services by Google as the engine, then open its settings (the gear).", "Choose Install voice data, then English (Australia). Download it and pick a voice."] },
  { id: "iphone", name: "iPhone and iPad", steps: ["Open Settings, Accessibility, then Spoken Content (newer versions call it Read & Speak).", "Choose Voices, English, then an Australian voice such as Karen.", "Tap the download button beside it."] },
  { id: "windows", name: "Windows", steps: ["The quick way: open Kooka in Microsoft Edge. It has Australian voices such as Natasha built in.", "Or open Settings, Time & language, Speech.", "Under Manage voices choose Add voices, then English (Australia)."] },
  { id: "mac", name: "Mac", steps: ["Open System Settings, Accessibility, then Spoken Content (newer versions call it Read & Speak).", "Open the System voice menu and choose Manage Voices.", "Under English (Australia) download Karen or Lee."] },
];
function VoiceSteps({ first }: { first: string }) {
  const mine = HOW.filter((h) => h.id === first), others = HOW.filter((h) => h.id !== first), [more, setMore] = useState(false), list = !mine.length || more ? [...mine, ...others] : mine;
  return (
    <>
      <div className={s.how} data-one={list.length === 1 || undefined}>{list.map((h) => <div key={h.id}><h4>{h.name}</h4><ol>{h.steps.map((x) => <li key={x}>{x}</li>)}</ol></div>)}</div>
      <p className="small muted">Then close the browser fully and open Kooka again.</p>
      {mine.length > 0 && !more && <div><Button colour="plain" size="small" onClick={() => setMore(true)} style={{ marginLeft: -12 }}>Show the steps for other devices</Button></div>}
    </>
  );
}
