"use client";
import { Icon } from "@/components/ui";
import s from "./client.module.css";
/** Turns the client's spoken lines on or off during a call. */
export function VoiceToggle({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return <button type="button" role="switch" aria-checked={on} aria-label="Client's voice" className={s.voice} onClick={() => onChange(!on)}><Icon name="volume" size={20} />{on ? "On" : "Off"}</button>;
}
