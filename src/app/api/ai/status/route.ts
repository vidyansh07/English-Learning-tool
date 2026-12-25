import type { AiStatus } from "@/lib/ai-types";
import { checkAccess } from "@/server/guard";
import { chatRoutes, speechRoute } from "@/server/provider";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const routes = chatRoutes(), access = await checkAccess(req);
  const body: AiStatus = { configured: routes.length > 0, speech: Boolean(speechRoute()), provider: access.ok ? (routes[0]?.name ?? null) : null, access: access.ok, message: access.ok ? undefined : access.message };
  return Response.json(body, { headers: { "Cache-Control": "no-store" } });
}
