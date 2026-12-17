import { adminRoute, logActivity } from "@/lib/server/api";
import { HttpError } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

/** DELETE — removes an old resume from the history (not the current one). The PDF stays in the media library. */
export const DELETE = adminRoute<{ id: string }>(async ({ params, auth }) => {
  const settings = await db().resumeSettings.findUnique({ where: { id: "main" }, select: { currentId: true } });
  if (settings?.currentId === params.id) throw new HttpError(409, "This is the current resume. Upload or choose another one first.");
  const row = await db().resume.delete({ where: { id: params.id } });
  await logActivity(auth.user.id, "delete", "resume", params.id, `Removed ${row.fileName} from the resume history`);
  return { ok: true };
});
