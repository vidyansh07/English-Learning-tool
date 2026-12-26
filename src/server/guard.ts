import "server-only";
/**
 * Who may use the paid AI key. A public website with an open AI route would let strangers spend
 * your quota, so in production the routes stay closed until one of these is set:
 *   APP_PASSCODE    a secret word you type once in Settings on each device
 *   ALLOWED_EMAILS  comma-separated emails allowed after signing in with Supabase
 */
import { createHash, timingSafeEqual } from "node:crypto";

export type Access = { ok: true } | { ok: false; status: number; reason: "locked" | "wrong-passcode" | "not-allowed" | "too-many"; message: string };

const digest = (s: string) => createHash("sha256").update(s).digest();
const sameSecret = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

function decode(v: string | null): string | undefined { if (!v) return undefined; try { return decodeURIComponent(v).trim(); } catch { return v.trim(); } }

export async function checkAccess(req: Request, env: NodeJS.ProcessEnv = process.env): Promise<Access> {
  const passcode = env.APP_PASSCODE?.trim(), emails = (env.ALLOWED_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (!passcode && !emails.length) {
    if (env.NODE_ENV !== "production") return { ok: true };
    return { ok: false, status: 403, reason: "locked", message: "AI is locked. Add APP_PASSCODE to the website settings on your host first." };
  }
  const given = decode(req.headers.get("x-app-passcode")), who = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (given && guesses(who) >= MAX_GUESSES) return { ok: false, status: 429, reason: "too-many", message: "Too many wrong passcodes. Wait ten minutes, then try again." };
  if (passcode && given && sameSecret(given, passcode)) return { ok: true };
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (emails.length && token) {
    const email = await emailFor(token, env);
    if (email && emails.includes(email)) return { ok: true };
    return { ok: false, status: 403, reason: "not-allowed", message: "This account is not on the list of people who can use AI here." };
  }
  if (given && passcode) wrongGuesses.set(who, [...(wrongGuesses.get(who) ?? []), Date.now()]);
  if (given && passcode) return { ok: false, status: 401, reason: "wrong-passcode", message: "That passcode is not right. Check it in Settings." };
  return { ok: false, status: 401, reason: "locked", message: passcode ? "Enter your app passcode in Settings to use AI." : "Sign in to use AI." };
}

/** Slow down guessing: ten wrong passcodes in ten minutes per address (per server instance). */
const MAX_GUESSES = 10, wrongGuesses = new Map<string, number[]>();
function guesses(who: string): number {
  if (wrongGuesses.size > 2000) wrongGuesses.clear();
  const recent = (wrongGuesses.get(who) ?? []).filter((t) => Date.now() - t < 10 * 60e3);
  if (recent.length) wrongGuesses.set(who, recent); else wrongGuesses.delete(who);
  return recent.length;
}

const known = new Map<string, { email: string | null; until: number }>();
async function emailFor(token: string, env: NodeJS.ProcessEnv): Promise<string | null> {
  const url = env.NEXT_PUBLIC_SUPABASE_URL, key = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  const id = digest(token).toString("hex"), hit = known.get(id);
  if (hit && hit.until > Date.now()) return hit.email;
  let email: string | null = null;
  try {
    const res = await fetch(`${url.replace(/\/$/, "")}/auth/v1/user`, { headers: { apikey: key, Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(6000) });
    if (!res.ok && res.status >= 500) return null; // do not cache an outage
    if (res.ok) { const u = (await res.json()) as { email?: string; email_confirmed_at?: string | null }; email = u.email && u.email_confirmed_at ? u.email.toLowerCase() : null; }
  } catch { return null; }
  if (known.size > 500) known.clear();
  known.set(id, { email, until: Date.now() + 5 * 60e3 });
  return email;
}

/** A light brake per server instance, on top of the provider's own limits. */
const hits: number[] = [];
export function tooMany(limit = 40, now = Date.now()): boolean {
  while (hits.length && now - hits[0]! > 60e3) hits.shift();
  if (hits.length >= limit) return true;
  hits.push(now);
  return false;
}
