import { TASKS, type TaskName } from "@/lib/ai-types";
import { checkAccess, tooMany } from "@/server/guard";
import { AiError, chatJson } from "@/server/provider";
import { PROMPTS } from "@/server/prompts";

export const maxDuration = 60;
const fail = (status: number, code: string, message: string) => Response.json({ code, message }, { status });

export async function POST(req: Request, ctx: { params: Promise<{ task: string }> }) {
  const { task } = await ctx.params;
  if (!Object.hasOwn(TASKS, task)) return fail(404, "unknown-task", "Unknown task.");
  const access = await checkAccess(req);
  if (!access.ok) return fail(access.status, access.reason, access.message);
  if (tooMany()) return fail(429, "busy", "Too many requests. Wait a minute.");
  const raw = await req.text();
  if (raw.length > 60_000) return fail(413, "too-long", "That text is too long.");
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return fail(400, "bad-request", "The request was not valid."); }
  const name = task as TaskName;
  const ask = TASKS[name].ask.safeParse(body);
  if (!ask.success) return fail(400, "bad-request", ask.error.issues[0]?.message ?? "The request was not valid.");
  const messages = (PROMPTS[name] as (a: unknown) => ReturnType<(typeof PROMPTS)["coach"]>)(ask.data);
  if (!messages) return fail(400, "bad-request", "That practice client does not exist.");
  try {
    const { data, by } = await chatJson(TASKS[name].answer, name, messages, { temperature: name === "roleplay" || name === "rewrite" ? 0.7 : 0.3 });
    return Response.json({ data, by });
  } catch (e) {
    if (e instanceof AiError) return fail(e.status, e.code, e.message);
    return fail(500, "failed", "Something went wrong. Try again.");
  }
}
