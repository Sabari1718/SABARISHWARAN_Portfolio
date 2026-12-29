import { z } from "zod";
import { adminRoute, logActivity, readJson } from "@/lib/server/api";
import { HttpError } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import type { SiteContent } from "@/lib/content/types";
import { publicMedia } from "@/lib/server/media";

/** GET — resume settings and every uploaded resume (newest first). */
export const GET = adminRoute(async () => {
  const [settings, items, latest] = await Promise.all([
    db().resumeSettings.findUnique({ where: { id: "main" } }),
    db().resume.findMany({ orderBy: { createdAt: "desc" }, include: { media: true } }),
    db().publishedContent.findFirst({ orderBy: { version: "desc" }, select: { content: true } }),
  ]);
  return {
    settings,
    published: (latest?.content as unknown as SiteContent | undefined)?.resume ?? null,
    items: items.map((r) => ({ id: r.id, fileName: r.fileName, createdAt: r.createdAt.toISOString(), current: settings?.currentId === r.id, media: publicMedia(r.media) })),
  };
});

const Body = z.object({ mediaId: z.string().regex(/^[a-z0-9]{10,40}$/i), fileName: z.string().trim().max(120).optional(), displayName: z.string().trim().max(120).optional(), resumeId: z.string().max(40).optional() });

/**
 * POST { mediaId, fileName? } — makes an uploaded PDF the current resume. Called only after the upload finished
 * and was checked, so the previous resume stays live until the new one is safely stored.
 */
export const POST = adminRoute(async ({ request, auth }) => {
  const body = Body.parse(await readJson(request, 10_000));
  const media = await db().media.findUnique({ where: { id: body.mediaId }, select: { id: true, kind: true, status: true, fileName: true } });
  if (!media || media.status !== "ready" || media.kind !== "document") throw new HttpError(422, "That file is not a finished PDF upload.");
  const settings = await db().resumeSettings.findUnique({ where: { id: "main" }, select: { id: true } });
  if (!settings) throw new HttpError(409, "There is no content yet. Import the current portfolio from the Dashboard first.");
  const raw = (body.fileName || "Sabarishwaran_Resume.pdf").replace(/[^\w.-]+/g, "-").replace(/-{2,}/g, "-");
  const fileName = raw.toLowerCase().endsWith(".pdf") ? raw : `${raw}.pdf`;
  const resume = await db().$transaction(async (tx) => {
    if (body.displayName !== undefined) {
      await tx.media.update({ where: { id: media.id }, data: { alt: body.displayName } });
    }
    const created = body.resumeId
      ? await tx.resume.update({ where: { id: body.resumeId, mediaId: media.id }, data: { fileName } })
      : await tx.resume.create({ data: { mediaId: media.id, fileName } });
    await tx.resumeSettings.update({ where: { id: "main" }, data: { currentId: created.id } });
    return created;
  });
  await logActivity(auth.user.id, "update", "resume", resume.id, `Saved resume draft ${fileName}`);
  return { id: resume.id };
});
