/** Where a lesson leads back to. Lessons started from Today carry ?from=/ and return there; all others belong to the path. */
import type { lessonById } from "@/engine/curriculum";

export type LessonInfo = NonNullable<ReturnType<typeof lessonById>>;
export const PATH = "/path";
export const backLabel = (exitHref: string) => ({ "/": "Back to today's plan", [PATH]: "Back to the path" })[exitHref] ?? "Go back";
/** Another lesson that keeps the same way back. */
export const lessonHref = (id: string, exitHref: string) => `/lesson/${id}${exitHref === PATH ? "" : `?from=${encodeURIComponent(exitHref)}`}`;
