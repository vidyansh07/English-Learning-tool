"use client";
/** Sign in with a password first: it needs no email and also works inside the installed app. The email link is a second choice. */
import { useEffect, useState, type FormEvent } from "react";
import { Button, Field, Notice } from "@/components/ui";
import { sendLoginLink, signInWithPassword, verifyCode } from "@/lib/sync";
import { Steps } from "./Part";
import s from "./settings.module.css";

const OTHER_BROWSER = "This link was opened in another browser than the one that asked for it, so it cannot sign you in here. Sign in with your password, or ask for a new link here and open it here.";
const OLD_LINK = "This link is too old or was used before. Sign in with your password, or ask for a new link.";
/** Supabase answers in English for developers. Say what happened and what to do next. */
export function friendly(m: string): string {
  if (/invalid login credentials/i.test(m)) return "This email and password do not match. Check both, then try again. It is the user you added in Supabase under Authentication, not your Supabase login.";
  if (/email not confirmed/i.test(m)) return "This email is not confirmed yet. In Supabase, open Authentication, then Users. Delete this user and add it again with Auto Confirm User switched on.";
  if (/email rate limit|over_email_send/i.test(m)) return "Supabase sends only a few emails an hour, and that number is used up. Try again in an hour, or sign in with your password.";
  if (/security purposes/i.test(m)) return "You asked for a link a moment ago. Wait a minute, then try again.";
  if (/rate limit|too many/i.test(m)) return "Too many tries in a short time. Wait a few minutes, then try again.";
  if (/not authorized/i.test(m)) return "Supabase's own email service writes only to people in your Supabase project. Use the email of your Supabase account, or sign in with your password.";
  if (/code verifier|flow state/i.test(m)) return OTHER_BROWSER;
  if (/signups? not allowed|user not found/i.test(m)) return "There is no user with this email, and new sign-ups are closed. Add the user in Supabase under Authentication, then Users.";
  if (/expired|invalid.*(token|otp)|token.*invalid/i.test(m)) return "That code is wrong or too old. Ask for a new email.";
  if (/validate email|email address.*invalid|invalid.*email/i.test(m)) return "Check the email address. Something in it is not right.";
  if (/fetch|network|timed? ?out/i.test(m)) return "No answer from the server. Check your internet and try again.";
  return `Signing in did not work. The server says: ${m}`;
}

/** While this browser checks its own link, the secret for it is stored here. A browser that never asked has none. */
const hasSecret = () => { try { return Object.keys(localStorage).some((k) => k.endsWith("code-verifier")); } catch { return false; } };
/** A sign-in link that did not work leaves its traces in the address. Read them, then clean the address. */
function useBadLink(): string | null {
  const [bad, setBad] = useState<string | null>(null);
  useEffect(() => {
    const secret = hasSecret();
    let looks = 0, timer: ReturnType<typeof setTimeout>;
    const look = () => {
      const url = new URL(location.href), error = [url.searchParams, new URLSearchParams(url.hash.slice(1))].some((q) => q.has("error") || q.has("error_code"));
      if (!error && !url.searchParams.has("code")) return; // no link, or a good one: Supabase has cleaned the address
      // A good link needs a moment: the server checks it first.
      if (!error && looks++ < (secret && hasSecret() ? 12 : 1)) { timer = setTimeout(look, 700); return; }
      setBad(error || secret ? OLD_LINK : OTHER_BROWSER);
      history.replaceState(history.state, "", `${url.pathname}#sync`);
      document.getElementById("sync")?.scrollIntoView({ block: "start" });
    };
    look();
    return () => clearTimeout(timer);
  }, []);
  return bad;
}

export function SignIn() {
  const [email, setEmail] = useState(""), [password, setPassword] = useState(""), [show, setShow] = useState(false), [way, setWay] = useState<"password" | "link" | "sent">("password"), [code, setCode] = useState("");
  const [busy, setBusy] = useState(false), [problem, setProblem] = useState<string | null>(null), badLink = useBadLink();
  const run = async (f: () => Promise<string | null>, ok?: () => void) => {
    setBusy(true); setProblem(null);
    let r: string | null;
    try { r = await f(); } catch (e) { r = (e as Error).message; }
    setBusy(false);
    if (r) setProblem(friendly(r)); else ok?.();
  };
  const submit = (f: () => Promise<string | null>, ok?: () => void) => (e: FormEvent) => { e.preventDefault(); void run(f, ok); };
  const go = (w: typeof way) => { setWay(w); setProblem(null); setCode(""); };
  const trouble = (problem ?? badLink) && <div role="alert"><Notice colour="bottlebrush">{problem ?? badLink}</Notice></div>;
  const mail = <Field label="Your email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />;
  if (way === "password") return (
    <form className={s.form} onSubmit={submit(() => signInWithPassword(email, password))}>
      {trouble}
      {mail}
      <Field label="Password" type={show ? "text" : "password"} required autoComplete="current-password" autoCapitalize="none" spellCheck={false} value={password} onChange={(e) => setPassword(e.target.value)} hint="The password you gave this user in Supabase. Use the same one on your other device." />
      <div className="row-wrap"><Button type="submit" disabled={busy || !email.includes("@") || !password}>{busy ? "Signing in" : "Sign in"}</Button><Button colour="plain" aria-pressed={show} onClick={() => setShow(!show)}>{show ? "Hide password" : "Show password"}</Button></div>
      <div><Button colour="plain" size="small" icon="paper" onClick={() => go("link")}>Email me a sign-in link instead</Button></div>
    </form>
  );
  if (way === "link") return (
    <form className={s.form} onSubmit={submit(() => sendLoginLink(email), () => go("sent"))}>
      {trouble}
      <p>You get one email with a link. Open it in this browser, on this device: in any other browser it does not work. Inside the installed app on an iPhone, use your password.</p>
      {mail}
      <div className="row-wrap"><Button type="submit" disabled={busy || !email.includes("@")}>{busy ? "Sending" : "Email me a sign-in link"}</Button><Button colour="plain" onClick={() => go("password")}>Use my password</Button></div>
    </form>
  );
  return (
    <div className={s.form}>
      <Notice colour="lagoon" icon="check">Email sent to {email.trim()}. Open the link in this browser, on this device. No email after five minutes? Look in your spam folder.</Notice>
      {trouble}
      <Steps title="My email shows a code">
        <form className={s.form} onSubmit={submit(() => verifyCode(email, code))}>
          <Field label="Code from the email" inputMode="numeric" autoComplete="one-time-code" maxLength={10} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
          <div><Button type="submit" disabled={busy || code.length < 6}>{busy ? "Checking" : "Use this code"}</Button></div>
        </form>
      </Steps>
      <div className="row-wrap"><Button colour="quiet" onClick={() => go("password")}>Use my password</Button><Button colour="plain" onClick={() => go("link")}>Use another email</Button></div>
    </div>
  );
}
