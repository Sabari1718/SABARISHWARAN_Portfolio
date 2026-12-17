import { z } from "zod";
import { adminRoute, logActivity, readJson } from "@/lib/server/api";
import { cropImage, publicMedia } from "@/lib/server/media";

const Body = z.object({ x: z.number().min(0), y: z.number().min(0), width: z.number().positive(), height: z.number().positive() });

/** POST { x, y, width, height } in image pixels — saves the crop as a NEW file (the original stays unchanged). */
export const POST = adminRoute<{ id: string }>(async ({ request, params, auth }) => {
  const area = Body.parse(await readJson(request, 10_000));
  const media = await cropImage(params.id, area, auth.user.id);
  await logActivity(auth.user.id, "crop", "media", media.id, `Cropped ${media.fileName}`);
  return { item: publicMedia(media) };
});
