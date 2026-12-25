"use client";
import { useState, type FormEvent } from "react";
import { Animal } from "@/components/art/Animal";
import { Button, Chip, Field, LinkButton, Notice } from "@/components/ui";
import { getPasscode, refreshAi, setPasscode, useAiStore, type useAi } from "@/lib/ai";
import { Part, Steps } from "./Part";
import s from "./settings.module.css";

export function AiSettings({ ai }: { ai: ReturnType<typeof useAi> }) {
  const [code, setCode] = useState(getPasscode), [had] = useState(Boolean(code)), [show, setShow] = useState(false), [tried, setTried] = useState(false), busy = useAiStore((x) => x.loading);
  const { ready, speech, checking, status } = ai, unreachable = status?.message === "Could not reach the server.";
  // The server knows how this website is locked: with a passcode, with a list of emails, or not opened yet.
  const locked = Boolean(status?.configured && !ready), why = status?.message ?? "", asks = locked && /passcode/i.test(why) && !/APP_PASSCODE/.test(why), signIn = locked && /sign in/i.test(why);
  const save = (e: FormEvent) => { e.preventDefault(); setTried(true); setPasscode(code); };
  return (
    <Part id="ai" title="AI coach" intro="Optional. All games, lessons and scores work without it. With it you get corrections in full sentences, live role-play with a client, scripts for your business and drills from your own mistakes.">
      <div className={s.state} data-on={ready || undefined} role="status">
        <Animal name="kookaburra" mood={ready ? "happy" : "calm"} size={64} />
        <div className="grow"><strong>{ready ? "AI is on" : checking ? "Checking the connection" : unreachable ? "No answer from the server" : status?.configured ? "AI is locked on this device" : "AI is not set up yet"}</strong>
          <p>{ready ? `${status?.provider ?? "Your AI service"} answers. ${speech ? "It can also turn your recording into text when the browser cannot." : "Your browser turns speech into text."}` : checking ? "One moment." : unreachable ? "Check your internet, then try again. Everything without AI keeps working." : locked ? why.replace(" in Settings", "") || "The website did not say why." : "The website needs a free key first. The steps are below."}</p></div>
        {signIn && !checking && <LinkButton href="#sync" size="small">Go to sign in</LinkButton>}
        {!checking && !ready && <Button size="small" colour="quiet" icon="refresh" onClick={() => void refreshAi()}>Check again</Button>}
      </div>
      {(asks || had || tried) && (
        <form className={s.form} onSubmit={save}>
          <Field label="App passcode" type={show ? "text" : "password"} value={code} onChange={(e) => { setCode(e.target.value); setTried(false); }} hint="Saved only on this device. It stops strangers from using your AI limit." autoCapitalize="none" spellCheck={false} />
          <div className="row-wrap"><Button type="submit" disabled={busy}>{busy && tried ? "Checking" : "Save passcode"}</Button><Button colour="plain" onClick={() => setShow(!show)} aria-pressed={show}>{show ? "Hide it" : "Show it"}</Button></div>
          {tried && !busy && status && !unreachable && (ready ? <p role="status"><Chip colour="gum" icon="check">Passcode works</Chip></p> : <Notice colour="bottlebrush">{/passcode is not right/.test(why) || !why ? "That passcode is not right. Check the spelling, then save again." : why}</Notice>)}
        </form>
      )}
      {!checking && !unreachable && !status?.configured && (
        <Steps title="How to turn it on" open>
          <ol><li>Make a free key at console.groq.com/keys.</li><li>In Vercel, add it to your project as <code>GROQ_API_KEY</code>. Add a secret word as <code>APP_PASSCODE</code>.</li><li>Redeploy, come back here and type the secret word.</li></ol>
          <p className="small muted">The full steps are in the file docs/SETUP.md in your project, part 2.</p>
        </Steps>
      )}
      <Steps title="What is sent, and to whom">
        <ul>
          <li>The sentence, script or role-play message you ask the AI to check goes to your own website, and from there to {status?.provider ?? "the AI service you connected (Groq, if you followed the guide)"}.</li>
          <li>When a task needs your business facts, such as a script, the facts from My story go with it.</li>
          <li>Your recording is sent only when the browser cannot turn speech into text by itself.</li>
          <li>Your scores, streak and history are never sent to the AI. When AI is off, nothing is sent.</li>
          <li>Voice typing is separate. In Chrome and Edge the browser sends your voice to Google or Microsoft to turn it into text. In Safari, Apple does this.</li>
        </ul>
      </Steps>
    </Part>
  );
}
