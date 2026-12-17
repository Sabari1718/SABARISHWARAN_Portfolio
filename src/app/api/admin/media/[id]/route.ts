import { z } from "zod";
import { adminRoute, logActivity, readJson } from "@/lib/server/api";
import { HttpError } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { mediaUsage, publicMedia } from "@/lib/server/media";

/** GET — one file with where it is used. */
export const GET = adminRoute<{ id: string }>(async ({ params }) => {
  const media = await db().media.findUnique({ where: { id: params.id } });
  if (!media || media.status !== "ready") throw new HttpError(404, "File not found.");
  return { item: publicMedia(media), usage: await mediaUsage(params.id) };
});

const Patch = z.object({ alt: z.string().trim().max(300) });

/** PATCH { alt } — the file's default alt text (used when a place has none of its own). */
export const PATCH = adminRoute<{ id: string }>(async ({ request, params, auth }) => {
  const { alt } = Patch.parse(await readJson(request, 10_000));
  const media = await db().media.update({ where: { id: params.id }, data: { alt } });
  await logActivity(auth.user.id, "update", "media", media.id, `Edited alt text of ${media.fileName}`);
  return { item: publicMedia(media) };
});

/** DELETE — only when the file is used nowhere in the draft and not on the live site. */
export const DELETE = adminRoute<{ id: string }>(async ({ params, auth }) => {
  const media = await db().media.findUnique({ where: { id: params.id }, select: { id: true, fileName: true } });
  if (!media) throw new HttpError(404, "File not found.");
  const { uses, live } = await mediaUsage(params.id);
  if (uses.length) throw new HttpError(409, `This file is still used (${uses.join(", ")}). Remove it from those places first.`, { uses });
  if (live) throw new HttpError(409, "The live site still shows this file. Publish your changes first, then delete it.");
  await db().media.delete({ where: { id: params.id } });
  await logActivity(auth.user.id, "delete", "media", params.id, `Deleted ${media.fileName}`);
  return { ok: true };
});
