import { z } from "zod";
import { adminRoute, readJson } from "@/lib/server/api";
import { HttpError } from "@/lib/server/auth";
import { startUpload } from "@/lib/server/media";

const Body = z.object({
  fileName: z.string().trim().min(1).max(200),
  mimeType: z.string().trim().min(1).max(100),
  size: z.number().int().positive(),
  kind: z.enum(["image", "video", "document"]).optional(),
});

/** POST { fileName, mimeType, size, kind? } — starts a chunked upload; answers { id, chunkSize, chunkCount }. */
export const POST = adminRoute(async ({ request, auth }) => {
  const parsed = Body.safeParse(await readJson(request, 10_000));
  if (!parsed.success) throw new HttpError(400, "Invalid upload request.");
  return startUpload({ ...parsed.data, userId: auth.user.id });
});
