import { z } from "zod";
import { adminRoute, logActivity, readJson } from "@/lib/server/api";
import { HttpError } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

const Body = z.object({ id: z.string().max(40).nullable() });

/** POST { id | null } — which uploaded resume the site offers (null = none; the buttons disappear). */
export const POST = adminRoute(async ({ request, auth }) => {
  const { id } = Body.parse(await readJson(request, 10_000));
  if (id && !(await db().resume.findUnique({ where: { id }, select: { id: true } }))) throw new HttpError(404, "That resume no longer exists.");
  await db().resumeSettings.update({ where: { id: "main" }, data: { currentId: id } });
  await logActivity(auth.user.id, "update", "resume", id, id ? "Switched the current resume" : "Removed the resume from the site");
  return { ok: true };
});
