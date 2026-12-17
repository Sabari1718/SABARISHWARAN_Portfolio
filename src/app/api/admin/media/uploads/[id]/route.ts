import { adminRoute } from "@/lib/server/api";
import { db } from "@/lib/server/db";

/** DELETE — cancels an unfinished upload (its received parts are removed). Finished files are not affected. */
export const DELETE = adminRoute<{ id: string }>(async ({ params }) => {
  await db().media.deleteMany({ where: { id: params.id, status: "pending" } });
  return { ok: true };
});
