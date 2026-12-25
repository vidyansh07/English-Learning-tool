import "server-only";
/** Talks to Groq first, then to any other OpenAI-compatible service you configure. */
import { z } from "zod";

export interface Route { name: string; base: string; key: string; model: string; groq: boolean }

export function chatRoutes(env: NodeJS.ProcessEnv = process.env): Route[] {
  const out: Route[] = [];
  if (env.GROQ_API_KEY) {
    const base = "https://api.groq.com/openai/v1", key = env.GROQ_API_KEY.trim();
    const models = [env.GROQ_MODEL?.trim() || "openai/gpt-oss-120b", env.GROQ_FALLBACK_MODEL?.trim() || "openai/gpt-oss-20b"];
    for (const model of new Set(models)) out.push({ name: "Groq", base, key, model, groq: true });
  }
  if (env.AI_API_KEY && env.AI_BASE_URL && env.AI_MODEL) out.push({ name: env.AI_NAME?.trim() || "Custom AI", base: env.AI_BASE_URL.trim().replace(/\/$/, ""), key: env.AI_API_KEY.trim(), model: env.AI_MODEL.trim(), groq: false });
  return out;
}
export function speechRoute(env: NodeJS.ProcessEnv = process.env): Route | null {
  if (env.GROQ_API_KEY) return { name: "Groq", base: "https://api.groq.com/openai/v1", key: env.GROQ_API_KEY.trim(), model: env.GROQ_STT_MODEL?.trim() || "whisper-large-v3-turbo", groq: true };
  if (env.AI_API_KEY && env.AI_BASE_URL && env.AI_STT_MODEL) return { name: env.AI_NAME?.trim() || "Custom AI", base: env.AI_BASE_URL.trim().replace(/\/$/, ""), key: env.AI_API_KEY.trim(), model: env.AI_STT_MODEL.trim(), groq: false };
  return null;
}

export class AiError extends Error {
  constructor(public code: "not-configured" | "busy" | "bad-key" | "failed", message: string, public status = 502) { super(message); }
}

export interface Msg { role: "system" | "user" | "assistant"; content: string }

export async function chatJson<S extends z.ZodType>(schema: S, name: string, messages: Msg[], opts: { maxTokens?: number; temperature?: number } = {}, env: NodeJS.ProcessEnv = process.env): Promise<{ data: z.infer<S>; by: string }> {
  const routes = chatRoutes(env);
  if (!routes.length) throw new AiError("not-configured", "No AI key is set on the server.", 503);
  const json = z.toJSONSchema(schema) as Record<string, unknown>;
  delete json.$schema;
  let last: AiError = new AiError("failed", "The AI service did not answer.");
  const deadline = Date.now() + 50_000; // the host stops us at 60 s
  for (const r of routes) {
    // First ask for a strict schema; if this model refuses it, ask for plain JSON and check it ourselves.
    for (const strict of [true, false]) {
      const left = deadline - Date.now();
      if (left < 3000) throw last;
      const body = {
        model: r.model, temperature: opts.temperature ?? 0.4, max_completion_tokens: opts.maxTokens ?? 2500,
        messages: strict ? messages : [...messages, { role: "system" as const, content: `Answer with one JSON object only, matching this JSON Schema: ${JSON.stringify(json)}` }],
        response_format: strict ? { type: "json_schema", json_schema: { name, strict: true, schema: json } } : { type: "json_object" },
        ...(r.groq && r.model.startsWith("openai/gpt-oss") ? { reasoning_effort: "low", include_reasoning: false } : {}),
      };
      let res: Response;
      try { res = await fetch(`${r.base}/chat/completions`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${r.key}` }, body: JSON.stringify(body), signal: AbortSignal.timeout(Math.min(25_000, left)) }); }
      catch { last = new AiError("failed", `${r.name} did not answer in time.`); break; }
      if (res.status === 401 || res.status === 403) { last = new AiError("bad-key", `${r.name} refused the key. Check it on your host.`); break; }
      if (res.status === 429) { last = new AiError("busy", "The free AI limit is used up for now. Try again in a minute.", 429); break; }
      if (res.status >= 500) { last = new AiError("failed", `${r.name} has a problem right now.`); break; }
      if (!res.ok) { last = new AiError("failed", `${r.name} could not handle this request.`); continue; }
      const out = (await res.json().catch(() => null)) as { choices?: { message?: { content?: string } }[] } | null;
      const parsed = schema.safeParse(parseJson(out?.choices?.[0]?.message?.content ?? ""));
      if (parsed.success) return { data: parsed.data as z.infer<S>, by: r.name };
      last = new AiError("failed", "The AI answer was not usable. Try again.");
    }
  }
  throw last;
}

export function parseJson(s: string): unknown {
  const t = s.trim().replace(/^```(?:json)?\s*|\s*```$/g, "");
  try { return JSON.parse(t); } catch { /* maybe text around it */ }
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch { /* give up */ } }
  return null;
}

export async function transcribeAudio(file: File, env: NodeJS.ProcessEnv = process.env): Promise<string> {
  const r = speechRoute(env);
  if (!r) throw new AiError("not-configured", "No speech service is set on the server.", 503);
  const form = new FormData();
  form.set("file", file, file.name || "speech.webm");
  form.set("model", r.model);
  form.set("language", "en");
  form.set("response_format", "json");
  form.set("temperature", "0");
  // Whisper tidies speech by default. A prompt that contains fillers makes it keep them.
  form.set("prompt", "Um, uh, so, eh, I mean, hmm, we built an AI agent for, uh, a clinic in Melbourne.");
  let res: Response;
  try { res = await fetch(`${r.base}/audio/transcriptions`, { method: "POST", headers: { Authorization: `Bearer ${r.key}` }, body: form, signal: AbortSignal.timeout(40000) }); }
  catch { throw new AiError("failed", `${r.name} did not answer in time.`); }
  if (res.status === 429) throw new AiError("busy", "The free AI limit is used up for now. Try again in a minute.", 429);
  if (res.status === 401 || res.status === 403) throw new AiError("bad-key", `${r.name} refused the key. Check it on your host.`);
  if (!res.ok) throw new AiError("failed", `${r.name} could not read this recording.`);
  const out = (await res.json().catch(() => null)) as { text?: string } | null;
  return (out?.text ?? "").trim();
}
