import { z } from "zod";
import { adminRoute, logActivity, readJson } from "@/lib/server/api";
import { importOriginalPortfolio } from "@/lib/server/import";

const Body = z.object({ force: z.boolean().optional() });

/** POST { force? } — imports the original portfolio (texts, dates, links, images, resume) and publishes it. */
export const POST = adminRoute(async ({ request, auth }) => {
  const { force = false } = Body.parse(await readJson(request, 10_000));
  const result = await importOriginalPortfolio(auth.user.id, new URL(request.url).origin, force);
  await logActivity(auth.user.id, "import", "site", String(result.version), `Imported the original portfolio (${result.files} files) and published version ${result.version}`);
  return result;
});
