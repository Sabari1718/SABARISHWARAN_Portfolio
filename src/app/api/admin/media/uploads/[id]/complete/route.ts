import { z } from "zod";
import { adminRoute, logActivity, readJson } from "@/lib/server/api";
import { completeUpload, publicMedia } from "@/lib/server/media";

const Body = z.object({ alt: z.string().max(300).optional(), kind: z.enum(["image", "video", "document"]).optional() });

/** POST { alt?, kind? } — checks the whole file (real type, size, image data), strips camera metadata, marks it ready. */
export const POST = adminRoute<{ id: string }>(async ({ request, params, auth }) => {
  const body = Body.parse(await readJson(request, 10_000));
  const media = await completeUpload(params.id, body);
  await logActivity(auth.user.id, "upload", "media", media.id, `Uploaded ${media.fileName} (${Math.round(media.size / 1024)} KB)`);
  return { item: publicMedia(media) };
});
