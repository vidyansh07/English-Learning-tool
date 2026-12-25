"use client";
import { useState } from "react";
import { Button, Icon, Notice } from "@/components/ui";
import { plural } from "@/components/progress/numbers";
import { resolveOwner, signOut, syncNow, useSync } from "@/lib/sync";
import { useNow } from "@/store/store";
import { exportBackup } from "./backup";
import { Part, Steps } from "./Part";
import { SignIn } from "./SignIn";
import s from "./settings.module.css";

export function SyncSettings() {
  const { state } = useSync();
  return (
    <Part id="sync" title="Sync" intro="The same progress on your phone and your laptop. You can practise offline on both; the work is joined later and nothing is counted twice.">
      {state === "off" ? <NotSetUp /> : state === "signed-out" ? <SignIn /> : state === "other-account" ? <OtherAccount /> : <SignedIn />}
    </Part>
  );
}
function NotSetUp() {
  return <>
    <div className={s.state}><Icon name="cloud" size={40} /><div className="grow"><strong>Sync is not set up yet</strong><p>Your progress stays on this device only. Until then, a backup file moves it to another one.</p></div></div>
    <Steps title="How to turn it on"><ol><li>Make a free project at supabase.com. Choose the Sydney region.</li><li>Run the file supabase/schema.sql once in its SQL Editor.</li><li>In Vercel, add the project address and the public key, then redeploy.</li><li>In Supabase, under Authentication, add yourself as a user with an email and a password. Then turn off new sign-ups.</li><li>Come back here and sign in with that email and password.</li></ol><p className="small muted">The full steps are in the file docs/SETUP.md in your project, part 3.</p></Steps>
  </>;
}
function SignedIn() {
  const { state, email, lastAt, error } = useSync(), now = useNow(20000), [leaving, setLeaving] = useState(false), ago = lastAt ? Math.floor((Math.max(now, lastAt) - lastAt) / 60e3) : null;
  return (
    <>
      <div className={s.state} data-on={state === "synced" || undefined} role="status">
        <Icon name={state === "error" ? "info" : "cloud"} size={40} />
        <div className="grow"><strong>{state === "syncing" ? "Joining your progress" : state === "synced" ? "Everything is saved online" : state === "offline" ? "You are offline" : "The last sync did not work"}</strong><p>{state === "offline" ? "Keep practising. Kooka syncs when the internet is back." : state === "error" ? "Your progress is safe on this device." : `Signed in as ${email}.`}{ago !== null && state !== "syncing" && <> Last synced {ago < 1 ? "just now" : ago < 60 ? `${plural(ago, "minute")} ago` : `${plural(Math.floor(ago / 60), "hour")} ago`}.</>}</p></div>
      </div>
      {state === "error" && error && <Notice colour="bottlebrush">{error}</Notice>}
      <div className="row-wrap"><Button icon="refresh" disabled={state === "syncing"} onClick={() => void syncNow()}>{state === "syncing" ? "Syncing" : "Sync now"}</Button><Button colour="quiet" disabled={leaving} onClick={() => { setLeaving(true); void signOut().finally(() => setLeaving(false)); }}>{leaving ? "Signing out" : "Sign out"}</Button></div>
      <p className="small muted">Signing out keeps your progress on this device and online.</p>
    </>
  );
}
function OtherAccount() {
  const { email } = useSync(), [sure, setSure] = useState(false), [busy, setBusy] = useState(false);
  const go = (how: "join" | "replace") => { setBusy(true); void resolveOwner(how).finally(() => setBusy(false)); };
  return (
    <>
      <Notice colour="wattle" icon="user">This device holds progress from another account. You are signed in as {email ?? "a new account"}. What should happen to the progress here?</Notice>
      <div className={s.choice}>
        <div><strong>It is mine too</strong><p>Join both. Nothing is lost.</p><Button disabled={busy} onClick={() => go("join")}>Join them</Button></div>
        <div><strong>It belongs to somebody else</strong><p>Delete the progress on this device and load my online copy.</p>{sure ? <Button colour="bottlebrush" disabled={busy} onClick={() => go("replace")}>Yes, delete it here</Button> : <Button colour="quiet" disabled={busy} onClick={() => setSure(true)}>Use my online copy</Button>}{sure && <Button colour="plain" size="small" icon="download" onClick={exportBackup}>Save a backup first</Button>}</div>
      </div>
      <Button colour="plain" onClick={() => void signOut()}>Sign out and decide later</Button>
    </>
  );
}
