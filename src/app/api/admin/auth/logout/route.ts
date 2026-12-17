import { cookies, draftMode } from "next/headers";
import { errorResponse, json, logActivity } from "@/lib/server/api";
import { clearedSessionCookies, getAdminAuth, HttpError, sameOrigin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

/** POST — ends this browser's session (the row is deleted, the cookie cleared) and leaves the draft preview. */
export async function POST(request: Request) {
  try {
    if (!sameOrigin(request)) throw new HttpError(403, "Request blocked: it did not come from this site.");
    const auth = await getAdminAuth();
    if (auth) {
      await db().adminSession.delete({ where: { id: auth.session.id } }).catch(() => undefined);
      await logActivity(auth.user.id, "logout", "session", null, "Signed out");
    }
    const jar = await cookies();
    for (const c of clearedSessionCookies()) jar.set(c);
    (await draftMode()).disable();
    return json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
