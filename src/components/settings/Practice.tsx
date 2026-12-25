"use client";
import Link from "next/link";
import { Segmented, Toggle } from "@/components/ui";
import type { Settings } from "@/store/state";
import { useProfile, useSettings, useStore } from "@/store/store";
import { Part } from "./Part";
import s from "./settings.module.css";

const PLAN: Record<Settings["dailyMinutes"], string> = { 5: "The daily mix and one short talk.", 15: "Your weakest point, the daily mix, one stop on your path and one talk.", 30: "Everything in 15 minutes, plus a client chat and hands-free listening.", 60: "Everything in 30 minutes, plus the Business Speaking Test." };
export function Practice() {
  const v = useSettings(), set = useStore((st) => st.setSettings), profile = useProfile();
  return (
    <Part id="practice" title="Your practice">
      <div className={s.block}>
        <h3>Minutes a day</h3>
        <Segmented label="Minutes a day" value={String(v.dailyMinutes)} onChange={(x) => set({ dailyMinutes: Number(x) as Settings["dailyMinutes"] })} options={[5, 15, 30, 60].map((n) => ({ value: String(n), label: `${n} min` }))} />
        <p className="small muted" aria-live="polite">{PLAN[v.dailyMinutes]}</p>
      </div>
      <div className={s.block}>
        <h3>Right now</h3>
        <Toggle label="I can't speak right now" hint="On a train or in an office. Speaking questions disappear until you turn this off." on={v.noMic} onChange={(noMic) => set({ noMic })} />
        <Toggle label="I can't listen right now" hint="No questions that need sound." on={v.noAudio} onChange={(noAudio) => set({ noAudio })} />
      </div>
      <div className={s.block}>
        <h3>In the games</h3>
        <Toggle label="Hindi hints" hint="Short Hindi meanings under new words." on={v.hindi} onChange={(hindi) => set({ hindi })} />
        <Toggle label="Timers" hint="Off removes countdowns and gives you plenty of time." on={v.timers} onChange={(timers) => set({ timers })} />
        <Toggle label="Sounds and buzz" hint="Small tones for right and wrong answers." on={v.sounds} onChange={(sounds) => set({ sounds })} />
      </div>
      <div className={s.block}>
        <h3>Colours</h3>
        <Segmented<Settings["theme"]> label="Colours" value={v.theme} onChange={(theme) => set({ theme })} options={[{ value: "system", label: "Like my device" }, { value: "light", label: "Light" }, { value: "dark", label: "Dark" }]} />
      </div>
      <p className={s.story}>{profile.business ? <>Stories and scripts use your facts about <strong>{profile.business}</strong>.</> : "Stories and scripts can use your own business."} <Link href="/my-story">{profile.business ? "Change my story" : "Fill in my story"}</Link></p>
    </Part>
  );
}
