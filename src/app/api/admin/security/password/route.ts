import { z } from "zod";
import { adminRoute, logActivity, readJson } from "@/lib/server/api";
import { HttpError } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { hashPassword, passwordProblem, verifyPassword } from "@/lib/server/password";

const Body = z.object({ currentPassword: z.string().min(1).max(200), newPassword: z.string().min(1).max(200) });

/** POST { currentPassword, newPassword } — every other signed-in browser is signed out. */
export const POST = adminRoute(async ({ request, auth }) => {
  const { currentPassword, newPassword } = Body.parse(await readJson(request, 10_000));
  const user = await db().adminUser.findUnique({ where: { id: auth.user.id } });
  if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) throw new HttpError(403, "The current password is incorrect.", { field: "currentPassword" });
  const problem = passwordProblem(newPassword);
  if (problem) throw new HttpError(422, problem, { field: "newPassword" });
  if (await verifyPassword(newPassword, user.passwordHash)) throw new HttpError(422, "Choose a password different from the current one.", { field: "newPassword" });
  await db().$transaction([
    db().adminUser.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(newPassword), passwordChangedAt: new Date() } }),
    db().adminSession.deleteMany({ where: { userId: user.id, NOT: { id: auth.session.id } } }),
  ]);
  await logActivity(user.id, "security", "account", user.id, "Changed the password (other sessions signed out)");
  return { ok: true };
});
