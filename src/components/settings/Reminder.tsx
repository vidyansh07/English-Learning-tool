"use client";
import { useState } from "react";
import { Button, Field } from "@/components/ui";
import { useSettings } from "@/store/store";
import { saveReminder } from "./backup";
import { Part } from "./Part";
import s from "./settings.module.css";

export function Reminder() {
  const { dailyMinutes } = useSettings(), [time, setTime] = useState("19:30"), [saved, setSaved] = useState(false);
  return (
    <Part id="reminder" title="Daily reminder" intro="Kooka sends no notifications. Your calendar does it better: choose a time when you are usually free.">
      <div className={s.when}>
        <Field label="Every day at" type="time" value={time} onChange={(e) => { setTime(e.target.value); setSaved(false); }} />
        <Button icon="download" disabled={!time} onClick={() => { saveReminder(time, dailyMinutes); setSaved(true); }}>Add to my calendar</Button>
      </div>
      <p className="small muted" role="status">{saved ? "Open the file kooka-reminder.ics and confirm. To change the time later, delete the old event in your calendar first." : "This saves a small calendar file. It works with Google, Apple and Outlook calendars."}</p>
    </Part>
  );
}
