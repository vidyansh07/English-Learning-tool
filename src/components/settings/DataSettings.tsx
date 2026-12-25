"use client";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Button, Field, LinkButton, Notice, Sheet } from "@/components/ui";
import { deleteOnlineCopy, signOut, useSync } from "@/lib/sync";
import { snapshot, useStore } from "@/store/store";
import { exportBackup, joinReport, readBackup, wipeDevice } from "./backup";
import { Damaged } from "./Damaged";
import { Part } from "./Part";
import s from "./settings.module.css";

const WORD = "delete";
type Where = "here" | "both";
export function DataSettings() {
  const online = useSync((x) => Boolean(x.email));
  const file = useRef<HTMLInputElement>(null), [note, setNote] = useState<{ good: boolean; text: string; home?: boolean } | null>(null), [asking, setAsking] = useState(false), [gone, setGone] = useState<Where | null>(null);
  const load = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = ""; // the same file can be chosen again
    if (!f) return;
    const r = await readBackup(f);
    if (!r.ok) { setNote({ good: false, text: r.message }); return; }
    const before = snapshot(useStore.getState());
    useStore.getState().absorb(r.state);
    setGone(null);
    setNote({ good: true, text: joinReport(before, snapshot(useStore.getState())), home: true });
  };
  return (
    <Part id="data" title="Your data" intro={online ? "Your progress is stored in this browser and in your online copy. A backup file is a third copy that only you have." : "Everything is stored in this browser. Clearing the browser's data deletes it, so keep a backup now and then."}>
      <Damaged />
      <div className={s.block}>
        <div className="row-wrap"><Button icon="download" onClick={() => { exportBackup(); setNote({ good: true, text: "Backup saved. Look in your downloads for a file that starts with kooka-backup." }); }}>Save a backup</Button><Button colour="quiet" icon="upload" onClick={() => file.current?.click()}>Load a backup</Button></div>
        <input ref={file} type="file" accept=".json,application/json" className="sr" tabIndex={-1} aria-label="Backup file" onChange={(e) => void load(e)} />
        <p className="small muted">Loading a backup joins it with what is here. It replaces nothing.</p>
        {note && <div role="status"><Notice colour={note.good ? "gum" : "bottlebrush"} icon={note.good ? "check" : "info"}>{note.text}{note.home && <> <LinkButton href="/" size="small" colour="quiet">Go to Today</LinkButton></>}</Notice></div>}
      </div>
      <div className={s.block}>
        <h3>Start again from zero</h3>
        {gone ? <div role="status"><Notice colour="gum" icon="check">Everything on this device is deleted{gone === "both" ? ", and so is your online copy" : ""}. <LinkButton href="/" size="small" colour="quiet">Start fresh</LinkButton></Notice></div> : <><p className="muted">Deletes your answers, streak, badges, mistakes, scripts and saved passcode on this device.{online && " You can choose to delete your online copy too."}</p><div><Button colour="quiet" icon="trash" onClick={() => setAsking(true)}>Delete my progress</Button></div></>}
      </div>
      <Sheet open={asking} onClose={() => setAsking(false)} label="Delete my progress?">{asking && <Confirm onClose={() => setAsking(false)} onDone={(where) => { setAsking(false); setNote(null); setGone(where); }} />}</Sheet>
    </Part>
  );
}

const CHOICES: { id: Where; name: string; line: string }[] = [
  { id: "here", name: "Only on this device", line: "Your online copy stays. It comes back when you sign in again." },
  { id: "both", name: "Here and online", line: "Nothing is left online. A phone or laptop that is still signed in sends its own copy again, so delete your progress there too." },
];
function Confirm({ onClose, onDone }: { onClose: () => void; onDone: (where: Where) => void }) {
  const [word, setWord] = useState(""), [busy, setBusy] = useState(false), [where, setWhere] = useState<Where>("here"), [problem, setProblem] = useState(false);
  // With somebody else's progress on this device, the online copy is not a copy of what is here.
  const signedIn = useSync((x) => Boolean(x.email)), mine = useSync((x) => x.state !== "other-account"), ok = word.trim().toLowerCase() === WORD;
  const go = async (e: FormEvent) => {
    e.preventDefault();
    if (!ok || busy) return;
    setBusy(true); setProblem(false);
    if (signedIn && where === "both") {
      // Online first: if that fails, nothing here is touched and the learner can try again.
      const failed = await deleteOnlineCopy().catch(() => "failed");
      if (failed) { setBusy(false); setProblem(true); return; }
      wipeDevice(); // signing out syncs once more: it must not send the old work again
    }
    // Signed in, the online copy would come straight back with the next sync.
    // Only here: send the latest work online first. Both: do not send an empty copy back.
    if (signedIn) await signOut(where !== "both").catch(() => {});
    wipeDevice();
    onDone(signedIn ? where : "here");
  };
  return (
    <form className="stack" onSubmit={(e) => void go(e)}>
      <h2>Delete my progress?</h2>
      <p>This cannot be undone. Save a backup first if you are not sure.</p>
      {signedIn && mine && <fieldset className={s.where}><legend className="sr">Where to delete</legend>{CHOICES.map((c) => <label key={c.id} data-on={where === c.id || undefined}><input type="radio" name="where" checked={where === c.id} onChange={() => { setWhere(c.id); setProblem(false); }} /><span><strong>{c.name}</strong><span className="small muted">{c.line}</span></span></label>)}</fieldset>}
      {signedIn && <p className="small muted">You will be signed out on this device.</p>}
      <Button colour="quiet" icon="download" onClick={exportBackup}>Save a backup</Button>
      <Field label={`Type the word "${WORD}"`} value={word} onChange={(e) => setWord(e.target.value)} autoCapitalize="none" spellCheck={false} />
      {problem && <div role="alert"><Notice colour="bottlebrush">The online copy could not be deleted, so nothing was changed. Check your internet and try again.</Notice></div>}
      <div className="row-wrap"><Button type="submit" colour="bottlebrush" disabled={!ok || busy}>{busy ? "Deleting" : "Delete everything"}</Button><Button colour="plain" onClick={onClose}>Keep my progress</Button></div>
    </form>
  );
}
