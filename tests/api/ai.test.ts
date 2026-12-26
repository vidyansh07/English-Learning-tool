import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { checkAccess } from "@/server/guard";
import { AiError, chatJson, chatRoutes, parseJson, speechRoute, transcribeAudio } from "@/server/provider";
import { PROMPTS } from "@/server/prompts";
import { TASKS, type TaskName } from "@/lib/ai-types";
import { POST } from "@/app/api/ai/[task]/route";

const env = (o: Record<string, string>) => ({ NODE_ENV: "production", ...o }) as unknown as NodeJS.ProcessEnv;
const req = (h: Record<string, string> = {}) => new Request("https://app.test/api", { headers: h });
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("who can use the AI key", () => {
  it("is closed on a public site until a lock is set", async () => expect(await checkAccess(req(), env({}))).toMatchObject({ ok: false, status: 403, reason: "locked" }));
  it("is open on your own computer", async () => expect(await checkAccess(req(), env({ NODE_ENV: "development" }))).toEqual({ ok: true }));
  it("checks the passcode, also with unusual letters", async () => {
    const e = env({ APP_PASSCODE: "नमस्ते kooka" });
    expect(await checkAccess(req({ "x-app-passcode": encodeURIComponent("नमस्ते kooka") }), e)).toEqual({ ok: true });
    expect(await checkAccess(req({ "x-app-passcode": "guess" }), e)).toMatchObject({ ok: false, reason: "wrong-passcode" });
    expect(await checkAccess(req(), e)).toMatchObject({ ok: false, status: 401 });
  });
  it("stops a guesser after ten wrong passcodes but not other people", async () => {
    const e = env({ APP_PASSCODE: "four random words here" }), from = (ip: string, pass: string) => checkAccess(req({ "x-app-passcode": pass, "x-forwarded-for": ip }), e);
    for (let i = 0; i < 10; i++) expect(await from("9.9.9.9", `guess${i}`)).toMatchObject({ reason: "wrong-passcode" });
    expect(await from("9.9.9.9", "four%20random%20words%20here")).toMatchObject({ ok: false, status: 429, reason: "too-many" });
    expect(await from("8.8.8.8", "four%20random%20words%20here")).toEqual({ ok: true });
  });
  it("lets only listed, confirmed emails in", async () => {
    const e = env({ ALLOWED_EMAILS: "me@example.com", NEXT_PUBLIC_SUPABASE_URL: "https://db.test", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "public" });
    const as = (u: object, ok = true) => vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(u), { status: ok ? 200 : 401 })));
    as({ email: "Me@Example.com", email_confirmed_at: "2026-01-01" });
    expect(await checkAccess(req({ authorization: "Bearer t1" }), e)).toEqual({ ok: true });
    as({ email: "other@example.com", email_confirmed_at: "2026-01-01" });
    expect(await checkAccess(req({ authorization: "Bearer t2" }), e)).toMatchObject({ ok: false, reason: "not-allowed" });
    as({ email: "me@example.com", email_confirmed_at: null });
    expect(await checkAccess(req({ authorization: "Bearer t3" }), e)).toMatchObject({ ok: false });
    as({}, false);
    expect(await checkAccess(req({ authorization: "Bearer t4" }), e)).toMatchObject({ ok: false });
  });
});

describe("AI providers", () => {
  const S = z.strictObject({ word: z.string() });
  const answer = (content: string, status = 200) => new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status });
  const msgs = [{ role: "user" as const, content: "hi" }];
  const both = env({ GROQ_API_KEY: "g", AI_API_KEY: "k", AI_BASE_URL: "https://other.test/v1/", AI_MODEL: "m" });
  it("uses Groq first and any other service after it", () => {
    expect(chatRoutes(both).map((r) => r.model)).toEqual(["openai/gpt-oss-120b", "openai/gpt-oss-20b", "m"]);
    expect(speechRoute(both)!.model).toBe("whisper-large-v3-turbo");
    expect(chatRoutes(env({}))).toEqual([]);
  });
  it("sends a strict schema and reads the answer", async () => {
    const f = vi.fn(async (_u: string, _i: RequestInit) => answer('{"word":"solid"}'));
    vi.stubGlobal("fetch", f);
    expect((await chatJson(S, "t", msgs, {}, both)).data).toEqual({ word: "solid" });
    const body = JSON.parse(f.mock.calls[0]![1].body as string);
    expect(f.mock.calls[0]![0]).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect(body.response_format.json_schema).toMatchObject({ name: "t", strict: true, schema: { additionalProperties: false, required: ["word"] } });
    expect(body).toMatchObject({ reasoning_effort: "low", include_reasoning: false });
  });
  it("falls back to plain JSON, then to the next service", async () => {
    const f = vi.fn().mockResolvedValueOnce(answer("", 400)).mockResolvedValueOnce(answer("Sure! {\"word\":\"clear\"}"));
    vi.stubGlobal("fetch", f);
    expect((await chatJson(S, "t", msgs, {}, both)).data.word).toBe("clear");
    const g = vi.fn(async (u: string) => (u.includes("groq") ? answer("", 429) : answer('{"word":"other"}')));
    vi.stubGlobal("fetch", g);
    expect(await chatJson(S, "t", msgs, {}, both)).toEqual({ data: { word: "other" }, by: "Custom AI" });
  });
  it("explains limits, bad keys and missing setup", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => answer("", 429)));
    await expect(chatJson(S, "t", msgs, {}, env({ GROQ_API_KEY: "g" }))).rejects.toMatchObject({ code: "busy", status: 429 });
    vi.stubGlobal("fetch", vi.fn(async () => answer("", 401)));
    await expect(chatJson(S, "t", msgs, {}, env({ GROQ_API_KEY: "g" }))).rejects.toMatchObject({ code: "bad-key" });
    await expect(chatJson(S, "t", msgs, {}, env({}))).rejects.toBeInstanceOf(AiError);
  });
  it("sends recordings to Whisper with a prompt that keeps fillers", async () => {
    const f = vi.fn(async (_u: string, _i: RequestInit) => new Response(JSON.stringify({ text: " um hello " })));
    vi.stubGlobal("fetch", f);
    expect(await transcribeAudio(new File(["x"], "speech.webm", { type: "audio/webm" }), both)).toBe("um hello");
    const form = f.mock.calls[0]![1].body as FormData;
    expect([form.get("model"), form.get("language")]).toEqual(["whisper-large-v3-turbo", "en"]);
    expect(String(form.get("prompt"))).toMatch(/um, uh/i);
  });
  it("reads JSON inside other text", () => { expect(parseJson("```json\n{\"a\":1}\n```")).toEqual({ a: 1 }); expect(parseJson("no")).toBeNull(); });
});

describe("AI route", () => {
  const post = (task: string, body: unknown) => POST(new Request("https://app.test/api/ai/x", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }), { params: Promise.resolve({ task }) });
  it("refuses unknown tasks, bad bodies and strangers", async () => {
    vi.stubEnv("NODE_ENV", "development");
    expect((await post("nope", {})).status).toBe(404);
    expect((await post("constructor", {})).status).toBe(404);
    expect((await post("coach", "{")).status).toBe(400);
    expect((await post("coach", { text: "" })).status).toBe(400);
    expect((await post("coach", "x".repeat(70_000))).status).toBe(413);
    expect((await post("roleplay", { persona: "p-nobody", turns: [] })).status).toBe(400);
    vi.stubEnv("NODE_ENV", "production");
    expect((await post("coach", { text: "hello there", task: "t" })).status).toBe(403);
  });
  it("answers with checked data and never leaks the key", async () => {
    vi.stubEnv("NODE_ENV", "development"); vi.stubEnv("GROQ_API_KEY", "secret-key");
    const good = { score: 80, heard: "h", confusing: [], better: "b", tip: "t" };
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(good) } }] }))));
    const res = await post("explain", { topic: "API", listener: "a client", text: "It is a bridge between two tools." });
    expect(await res.json()).toEqual({ data: good, by: "Groq" });
    vi.stubGlobal("fetch", vi.fn(async () => new Response("secret-key is wrong", { status: 401 })));
    const bad = await post("explain", { topic: "API", listener: "a client", text: "It is a bridge." });
    expect(bad.status).toBe(502);
    expect(await bad.text()).not.toContain("secret-key");
  });
  it("has a prompt and a strict-ready schema for every task", () => {
    for (const name of Object.keys(TASKS) as TaskName[]) {
      expect(PROMPTS[name]).toBeTypeOf("function");
      const check = (n: Record<string, unknown>): void => { if (n.type === "object") { expect(n.additionalProperties).toBe(false); expect((n.required as string[]).sort()).toEqual(Object.keys(n.properties as object).sort()); Object.values(n.properties as object).forEach((v) => check(v as Record<string, unknown>)); } if (n.type === "array") check(n.items as Record<string, unknown>); };
      check(z.toJSONSchema(TASKS[name].answer) as Record<string, unknown>);
    }
  });
});
