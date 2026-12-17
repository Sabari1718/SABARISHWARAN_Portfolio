import { adminRoute, logActivity } from "@/lib/server/api";
import { HttpError } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

/** GET — this admin's signed-in browsers. */
export const GET = adminRoute(async ({ auth }) => {
  const rows = await db().adminSession.findMany({
    where: { userId: auth.user.id, expiresAt: { gt: new Date() } },
    orderBy: { lastSeenAt: "desc" },
    select: { id: true, createdAt: true, lastSeenAt: true, expiresAt: true, ip: true, userAgent: true },
  });
  return { items: rows.map((s) => ({ ...s, current: s.id === auth.session.id })) };
});

/** DELETE ?id=<session> (one) or ?others=1 (all but this one) — signs those browsers out. */
export const DELETE = adminRoute(async ({ request, auth }) => {
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (url.searchParams.get("others") === "1") {
    const { count } = await db().adminSession.deleteMany({ where: { userId: auth.user.id, NOT: { id: auth.session.id } } });
    await logActivity(auth.user.id, "security", "session", null, `Signed out ${count} other session${count === 1 ? "" : "s"}`);
    return { count };
  }
  if (!id) throw new HttpError(400, "Which session?");
  if (id === auth.session.id) throw new HttpError(400, "Use “Sign out” to end this session.");
  const { count } = await db().adminSession.deleteMany({ where: { id, userId: auth.user.id } });
  if (count) await logActivity(auth.user.id, "security", "session", id, "Signed out a session");
  return { count };
});
