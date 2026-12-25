import { checkAccess, tooMany } from "@/server/guard";
import { AiError, transcribeAudio } from "@/server/provider";

export const maxDuration = 60;
/** Vercel accepts request bodies up to about 4.5 MB: roughly ten minutes of speech. */
const MAX = 4_300_000;
const fail = (status: number, code: string, message: string) => Response.json({ code, message }, { status });

export async function POST(req: Request) {
  const access = await checkAccess(req);
  if (!access.ok) return fail(access.status, access.reason, access.message);
  if (tooMany()) return fail(429, "busy", "Too many requests. Wait a minute.");
  if (Number(req.headers.get("content-length") ?? 0) > MAX + 10_000) return fail(413, "too-long", "That recording is too long. Keep it under five minutes.");
  const form = await req.formData().catch(() => null);
  const file = form?.get("audio");
  if (!(file instanceof File) || !file.size) return fail(400, "bad-request", "No recording arrived.");
  if (file.size > MAX) return fail(413, "too-long", "That recording is too long. Keep it under five minutes.");
  if (file.type && !/^(audio|video)\//.test(file.type)) return fail(415, "bad-request", "That file is not a recording.");
  try { return Response.json({ text: await transcribeAudio(file) }); }
  catch (e) { return e instanceof AiError ? fail(e.status, e.code, e.message) : fail(500, "failed", "Something went wrong. Try again."); }
}
