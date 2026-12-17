import { z } from "zod";
import { adminRoute, logActivity, readJson } from "@/lib/server/api";
import { publish, publishStatus } from "@/lib/server/publish";

/** GET — is there anything unpublished? which version is live? */
export const GET = adminRoute(async () => publishStatus());

const Body = z.object({ note: z.string().trim().max(300).optional() });

/** POST { note? } — publishes the draft; the public pages show it on their next visit (no rebuild). */
export const POST = adminRoute(async ({ request, auth }) => {
  const { note = "" } = Body.parse(await readJson(request, 10_000));
  const row = await publish(auth.user.id, note);
  await logActivity(auth.user.id, "publish", "site", String(row.version), `Published version ${row.version}${note ? ` — ${note}` : ""}`);
  return { version: row.version, publishedAt: row.publishedAt.toISOString() };
});
