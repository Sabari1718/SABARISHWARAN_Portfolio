import { cookies } from "next/headers";
import { z } from "zod";
import { errorResponse, json, logActivity, readJson } from "@/lib/server/api";
import { clientIp, createSession, HttpError, isHttps, sameOrigin, sessionCookie } from "@/lib/server/auth";
import { db, hasDatabase } from "@/lib/server/db";
import { verifyDummy, verifyPassword } from "@/lib/server/password";

/*
 * POST /api/admin/auth/login { email, password }
 * Rate limited in the database: 5 failed attempts per address and 10 per network address per 15 minutes.
 * A wrong e-mail and a wrong password take the same time and give the same answer.
 */

const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_EMAIL = 5;
const MAX_PER_IP = 10;

const Body = z.object({
  email: z.string().trim().toLowerCase().min(3).max(200),
  password: z.string().min(1).max(200),
});

export async function POST(request: Request) {
  try {
    if (!hasDatabase()) throw new HttpError(503, "The CMS database is not configured (DATABASE_URL).");
    if (!sameOrigin(request)) throw new HttpError(403, "Request blocked: it did not come from this site.");
    const parsed = Body.safeParse(await readJson(request, 10_000));
    if (!parsed.success) throw new HttpError(400, "Enter your email and password.");
    const { email, password } = parsed.data;
    const ip = clientIp(request.headers);
    const since = new Date(Date.now() - WINDOW_MS);

    const [byEmail, byIp] = await Promise.all([
      db().loginAttempt.findMany({ where: { email, success: false, createdAt: { gte: since } }, orderBy: { createdAt: "asc" }, select: { createdAt: true } }),
      db().loginAttempt.findMany({ where: { ip, success: false, createdAt: { gte: since } }, orderBy: { createdAt: "asc" }, select: { createdAt: true } }),
    ]);
    const blocked = byEmail.length >= MAX_PER_EMAIL ? byEmail : byIp.length >= MAX_PER_IP ? byIp : null;
    if (blocked) {
      const retryMs = blocked[0].createdAt.getTime() + WINDOW_MS - Date.now();
      const minutes = Math.max(1, Math.ceil(retryMs / 60000));
      return json(
        { error: `Too many failed sign-in attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.` },
        { status: 429, headers: { "Retry-After": String(Math.ceil(retryMs / 1000)) } },
      );
    }

    const user = await db().adminUser.findUnique({ where: { email } });
    const ok = user ? await verifyPassword(password, user.passwordHash) : (await verifyDummy(password), false);
    await db().loginAttempt.create({ data: { email, ip, success: ok } });
    if (!ok || !user) {
      return json({ error: "The email or password is incorrect." }, { status: 401 });
    }

    // housekeeping: forget old attempts and expired sessions
    await Promise.all([
      db().loginAttempt.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } } }),
      db().adminSession.deleteMany({ where: { expiresAt: { lt: new Date() } } }),
    ]);

    const { token } = await createSession(user.id, { ip, userAgent: request.headers.get("user-agent") ?? "" });
    await db().adminUser.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    (await cookies()).set(sessionCookie(token, isHttps(request)));
    await logActivity(user.id, "login", "session", null, `Signed in from ${ip}`);
    return json({ ok: true, user: { name: user.name, email: user.email } });
  } catch (error) {
    return errorResponse(error);
  }
}
