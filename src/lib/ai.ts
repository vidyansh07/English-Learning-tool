"use client";
/** Browser side of the AI features. Everything here is optional: screens must work when `ready` is false. */
import { useEffect } from "react";
import { create } from "zustand";
import type { AiStatus, TaskAnswer, TaskAsk, TaskName } from "./ai-types";
import { accessToken } from "./sync";

const PASS_KEY = "kooka-passcode";
export const getPasscode = () => (typeof localStorage === "undefined" ? "" : (localStorage.getItem(PASS_KEY) ?? ""));
export function setPasscode(v: string): void { if (v.trim()) localStorage.setItem(PASS_KEY, v.trim()); else localStorage.removeItem(PASS_KEY); void refreshAi(); }

async function headers(): Promise<Record<string, string>> {
  const h: Record<string, string> = {}, pass = getPasscode(), token = await accessToken();
  if (pass) h["x-app-passcode"] = encodeURIComponent(pass); // headers cannot carry every letter
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

interface AiStore { status: AiStatus | null; loading: boolean }
export const useAiStore = create<AiStore>()(() => ({ status: null, loading: false }));
export async function refreshAi(): Promise<void> {
  useAiStore.setState({ loading: true });
  try {
    const res = await fetch("/api/ai/status", { headers: await headers(), cache: "no-store" });
    if (!res.ok) throw new Error();
    useAiStore.setState({ status: (await res.json()) as AiStatus, loading: false });
  } catch { useAiStore.setState({ status: { configured: false, speech: false, provider: null, access: false, message: "Could not reach the server." }, loading: false }); }
}
let asked = false;
/** `ready` = AI can be used now. `speech` = Whisper can be used now. */
export function useAi(): { ready: boolean; speech: boolean; checking: boolean; status: AiStatus | null } {
  const { status, loading } = useAiStore();
  useEffect(() => { if (!asked) { asked = true; void refreshAi(); } }, []);
  return { ready: Boolean(status?.configured && status.access), speech: Boolean(status?.speech && status.access), checking: loading || !status, status };
}

export class AiProblem extends Error { constructor(message: string, public code: string) { super(message); } }
async function readProblem(res: Response): Promise<AiProblem> {
  const body = (await res.json().catch(() => null)) as { message?: string; code?: string } | null;
  return new AiProblem(body?.message ?? "The AI did not answer. Try again.", body?.code ?? "failed");
}
/** Ask the AI. Throws AiProblem with a message that can be shown to the learner. */
export async function askAi<T extends TaskName>(task: T, body: TaskAsk<T>, signal?: AbortSignal): Promise<TaskAnswer<T>> {
  let res: Response;
  try { res = await fetch(`/api/ai/${task}`, { method: "POST", headers: { "Content-Type": "application/json", ...(await headers()) }, body: JSON.stringify(body), signal }); }
  catch (e) { if ((e as Error).name === "AbortError") throw e; throw new AiProblem("No internet connection. The rest of the app still works.", "offline"); }
  if (!res.ok) throw await readProblem(res);
  return ((await res.json()) as { data: TaskAnswer<T> }).data;
}
export async function transcribe(audio: Blob): Promise<string> {
  const form = new FormData();
  form.set("audio", audio, `speech.${/mp4/.test(audio.type) ? "mp4" : /ogg/.test(audio.type) ? "ogg" : "webm"}`);
  const res = await fetch("/api/ai/transcribe", { method: "POST", headers: await headers(), body: form });
  if (!res.ok) throw await readProblem(res);
  return ((await res.json()) as { text: string }).text;
}
