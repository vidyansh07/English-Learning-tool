"use client";
import { Notice } from "@/components/ui";
import { useDevice, useInstalled } from "./device";
import { Part } from "./Part";
import s from "./settings.module.css";

const HOW = [
  { id: "android", name: "Android, in Chrome", steps: ["Tap the menu with three dots.", "Tap Add to Home screen, then Install."] },
  { id: "iphone", name: "iPhone and iPad, in Safari", steps: ["Tap the Share button.", "Scroll down and tap Add to Home Screen, then Add."] },
  { id: "laptop", name: "Laptop, in Chrome or Edge", steps: ["Look for the install icon at the end of the address bar.", "Click it, then Install."] },
];
export function Install() {
  const device = useDevice(), installed = useInstalled(), first = device === "windows" || device === "mac" ? "laptop" : device;
  return (
    <Part id="install" title="Use it like an app" intro="With an icon on your home screen, Kooka opens full screen and many games work offline.">
      {installed ? <Notice colour="gum" icon="check">Kooka is installed on this device.</Notice> : <div className={s.how}>{[...HOW].sort((a, b) => Number(b.id === first) - Number(a.id === first)).map((h) => <div key={h.id}><h4>{h.name}</h4><ol>{h.steps.map((x) => <li key={x}>{x}</li>)}</ol></div>)}</div>}
      {!installed && <p className="small muted">On an iPhone the installed app keeps its own progress. Turn on sync, or load a backup there once.</p>}
    </Part>
  );
}
