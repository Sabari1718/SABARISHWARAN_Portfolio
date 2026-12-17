import "server-only";
import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import { HttpError, requireAdmin, type AdminAuth } from "./auth";
import { db, hasDatabase } from "./db";

/*
 * Helpers shared by every /api/admin route: authorisation first (session + CSRF for writes), JSON in/out,
 * honest error messages (a failed save always answers with an error status, never with success).
 */

const NO_STORE = { "Cache-Control": "no-store" };

export function json(data: unknown, init: ResponseInit = {}): Response {
  return Response.json(data, { ...init, headers: { ...NO_STORE, ...(init.headers ?? {}) } });
}

function zodFields(error: ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    if (!fields[key]) fields[key] = issue.message;
  }
  return fields;
}

export function errorResponse(error: unknown): Response {
  if (error instanceof HttpError) return json({ error: error.message, ...(error.details ? { details: error.details } : {}) }, { status: error.status });
  if (error instanceof ZodError) return json({ error: "Some fields need attention.", fields: zodFields(error) }, { status: 422 });
  const code = (error as { code?: string } | null)?.code;
  if (code === "P2002") return json({ error: "That value is already used by another item — it must be unique." }, { status: 409 });
  if (code === "P2003") return json({ error: "This item is still in use elsewhere, so it can’t be removed or changed that way." }, { status: 409 });
  if (code === "P2025") return json({ error: "This item no longer exists. Reload the page." }, { status: 404 });
  console.error("[admin api]", error);
  return json({ error: "The server could not complete this request. Please try again." }, { status: 500 });
}

type Handler<P> = (ctx: { request: Request; auth: AdminAuth; params: P }) => Promise<unknown>;

/** Wraps an admin route handler: database configured → signed in → (writes) same origin + CSRF token. */
export function adminRoute<P = Record<string, never>>(handler: Handler<P>) {
  return async (request: Request, context: { params: Promise<P> }): Promise<Response> => {
    try {
      if (!hasDatabase()) throw new HttpError(503, "The CMS database is not configured (DATABASE_URL).");
      const auth = await requireAdmin(request);
      const params = (await context.params) as P;
      const result = await handler({ request, auth, params });
      return result instanceof Response ? result : json(result ?? { ok: true });
    } catch (error) {
      unstable_rethrow(error);
      return errorResponse(error);
    }
  };
}

/** Parses a JSON request body (max 1 MB by default). */
export async function readJson(request: Request, maxBytes = 1_000_000): Promise<unknown> {
  if (!(request.headers.get("content-type") ?? "").includes("application/json")) throw new HttpError(415, "Expected a JSON request.");
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > maxBytes) throw new HttpError(413, "The request is too large.");
  const text = await request.text();
  if (text.length > maxBytes) throw new HttpError(413, "The request is too large.");
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, "The request was not valid JSON.");
  }
}

/** Records an admin action (Security → Activity). Never blocks the action itself. */
export async function logActivity(userId: string | null, action: string, entity: string, entityId: string | null, summary: string) {
  try {
    await db().adminActivityLog.create({ data: { userId, action, entity, entityId, summary: summary.slice(0, 300) } });
  } catch (error) {
    console.error("[activity log]", error);
  }
}
