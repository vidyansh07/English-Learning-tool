"use client";
/**
 * Optional online sync with Supabase. The app always works from this device first;
 * sync joins copies with mergeStates(), so practising offline on two devices loses nothing.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect } from "react";
import { create } from "zustand";
import { mergeStates } from "@/store/merge";
import { reviveState, snapshot, useStore } from "@/store/store";
import type { State } from "@/store/state";

/** Vercel's Supabase integration sets the publishable key; older projects have the anon key. Next.js needs the full names here. */
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL || "", KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
export const syncAvailable = Boolean(URL_ && KEY);
const OWNER = "kooka-owner";

export type SyncState = "off" | "signed-out" | "syncing" | "synced" | "offline" | "error" | "other-account";
interface SyncStore { state: SyncState; email: string | null; lastAt: number | null; error: string | null }
export const useSync = create<SyncStore>()(() => ({ state: syncAvailable ? "signed-out" : "off", email: null, lastAt: null, error: null }));

let client: Promise<SupabaseClient> | null = null;
/** PKCE: a sign-in link works only in the browser that asked for it, so nobody can sign you in to their account with a link. */
const db = () => (client ??= import("@supabase/supabase-js").then((m) => m.createClient(URL_, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" } })));
export async function accessToken(): Promise<string | null> {
  if (!syncAvailable) return null;
  try { return (await (await db()).auth.getSession()).data.session?.access_token ?? null; } catch { return null; }
}

/** What goes online: everything except facts about this device. */
const forCloud = (s: State): State => ({ ...s, device: "cloud", lineage: 0, trial: null, ratings: s.trial ?? s.ratings });
/** Stable text, so equal progress compares equal whatever the key order. */
function canonical(v: unknown): string {
  return JSON.stringify(v, (_, x: unknown) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
}

let running: Promise<void> | null = null, again = false;
/** True while online progress is being taken in, so that change does not start another sync. */
let absorbing = false;
export function syncNow(): Promise<void> {
  if (!syncAvailable) return Promise.resolve();
  if (running) { again = true; return running; }
  running = run().finally(() => { running = null; if (again) { again = false; void syncNow(); } });
  return running;
}
async function run(): Promise<void> {
  const sb = await db();
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { useSync.setState({ state: "signed-out", email: null }); return; }
  const user = session.user;
  useSync.setState({ email: user.email ?? null });
  const owner = localStorage.getItem(OWNER);
  if (owner && owner !== user.id) { useSync.setState({ state: "other-account" }); return; }
  if (!navigator.onLine) { useSync.setState({ state: "offline" }); return; }
  useSync.setState({ state: "syncing", error: null });
  try {
    for (let i = 0; i < 5; i++) {
      const { data: row, error } = await sb.from("progress").select("data, rev").eq("user_id", user.id).maybeSingle();
      if (error) throw error;
      const remote = row ? reviveState(row.data, "cloud") : null;
      if (row && !remote) throw new Error("The online copy could not be read. Export a backup, then contact support.");
      if (remote) { absorbing = true; try { useStore.getState().absorb(remote); } finally { absorbing = false; } }
      const mine = forCloud(snapshot(useStore.getState()));
      localStorage.setItem(OWNER, user.id);
      if (remote && canonical(mergeStates(forCloud(remote), mine)) === canonical(forCloud(remote))) break;
      const now = new Date().toISOString();
      if (!row) {
        const { error: e } = await sb.from("progress").insert({ user_id: user.id, data: mine, rev: 1, updated_at: now });
        if (!e) break;
        if (e.code !== "23505") throw e; // another device created it first: read again
      } else {
        // Only write if nobody else wrote since we read.
        const { data: done, error: e } = await sb.from("progress").update({ data: mine, rev: row.rev + 1, updated_at: now }).eq("user_id", user.id).eq("rev", row.rev).select("rev");
        if (e) throw e;
        if (done?.length) break;
      }
      await new Promise((r) => setTimeout(r, 150 * (i + 1)));
    }
    useSync.setState({ state: "synced", lastAt: Date.now() });
  } catch (e) {
    const msg = (e as { message?: string }).message ?? "Sync failed.";
    useSync.setState({ state: navigator.onLine ? "error" : "offline", error: /relation .*progress|schema cache/i.test(msg) ? "The database table is missing. Run supabase/schema.sql once in your Supabase project." : msg });
  }
}

/** Email and password: needs no email at all, so it also works inside the installed app. */
export async function signInWithPassword(email: string, password: string): Promise<string | null> {
  const { error } = await (await db()).auth.signInWithPassword({ email: email.trim(), password });
  if (!error) void syncNow();
  return error?.message ?? null;
}
/** Remove the online copy. Another signed-in device would upload its own copy again. */
export async function deleteOnlineCopy(): Promise<string | null> {
  const sb = await db(), { data: { session } } = await sb.auth.getSession();
  if (!session) return "Sign in first.";
  const { error } = await sb.from("progress").delete().eq("user_id", session.user.id);
  return error?.message ?? null;
}
export async function sendLoginLink(email: string): Promise<string | null> {
  const { error } = await (await db()).auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: `${location.origin}/settings` } });
  return error?.message ?? null;
}
/** The six-digit code from the same email: needed when the link opens in another browser than the installed app. */
export async function verifyCode(email: string, code: string): Promise<string | null> {
  const { error } = await (await db()).auth.verifyOtp({ email: email.trim(), token: code.trim(), type: "email" });
  if (!error) void syncNow();
  return error?.message ?? null;
}
/** @param save Send the latest work online first. Use false after the online copy was deleted on purpose. */
export async function signOut(save = true): Promise<void> {
  if (save) await syncNow();
  await (await db()).auth.signOut({ scope: "local" });
  useSync.setState({ state: "signed-out", email: null });
}
/** This device holds progress from another account: keep it and join, or start from the account's copy. */
export async function resolveOwner(choice: "join" | "replace"): Promise<void> {
  if (choice === "replace") useStore.getState().reset();
  localStorage.removeItem(OWNER);
  await syncNow();
}

let wired = false;
/** Keep syncing while the app is open: on start, when you return, when you leave, and a little after changes. */
export function useAutoSync(): void {
  const ready = useStore((s) => s.ready);
  useEffect(() => {
    if (!ready || !syncAvailable || wired) return;
    wired = true;
    void db().then((sb) => sb.auth.onAuthStateChange((event) => { if (event === "SIGNED_IN" || event === "INITIAL_SESSION") setTimeout(() => void syncNow(), 0); if (event === "SIGNED_OUT") useSync.setState({ state: "signed-out", email: null }); }));
    let t: ReturnType<typeof setTimeout> | undefined;
    useStore.subscribe(() => {
      if (absorbing) return;
      clearTimeout(t);
      t = setTimeout(() => { if (useSync.getState().email) void syncNow(); }, 15000);
    });
    document.addEventListener("visibilitychange", () => { if (useSync.getState().email) void syncNow(); });
    window.addEventListener("online", () => { if (useSync.getState().email) void syncNow(); });
  }, [ready]);
}
