import { z } from "zod";
import { adminRoute, logActivity, readJson } from "@/lib/server/api";
import { restoreVersion } from "@/lib/server/publish";

const Body = z.object({ version: z.number().int().positive() });

/** POST { version } — copies an older version into the draft (publish to make it live). */
export const POST = adminRoute(async ({ request, auth }) => {
  const { version } = Body.parse(await readJson(request, 10_000));
  const result = await restoreVersion(version);
  await logActivity(auth.user.id, "restore", "site", String(version), `Restored version ${version} into the draft`);
  return result;
});
