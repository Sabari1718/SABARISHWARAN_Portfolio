import { adminRoute, logActivity } from "@/lib/server/api";
import { discardChanges } from "@/lib/server/publish";

/** POST — throws away every unpublished edit (the draft returns to the live version). */
export const POST = adminRoute(async ({ auth }) => {
  const result = await discardChanges();
  await logActivity(auth.user.id, "discard", "site", String(result.version), `Discarded unpublished changes (back to version ${result.version})`);
  return result;
});
