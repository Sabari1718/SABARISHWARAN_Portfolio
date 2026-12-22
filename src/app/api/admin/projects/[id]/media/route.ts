import { adminRoute, logActivity, readJson } from "@/lib/server/api";
import { HttpError } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { publicMedia } from "@/lib/server/media";
import { MAX_PER_ROLE, PROJECT_MEDIA_SLOTS, projectMediaListSchema } from "@/lib/content/project-config";

/**
 * PUT { items: [{ mediaId, role, alt, caption, focusX, focusY }] } — replaces ALL of one project's images and video
 * in one transaction (the order of `items` is the display order). Every file must exist, be ready and be the right
 * kind for its role; single roles (poster, cover, logo, thumbnail, video, video thumbnail) hold at most one file.
 * Files themselves are never changed or deleted here — only this project's references to them.
 */
export const PUT = adminRoute<{ id: string }>(async ({ request, params, auth }) => {
  const body = (await readJson(request, 200_000)) as { items?: unknown };
  const items = projectMediaListSchema.parse(body.items ?? []);
  const project = await db().project.findUnique({ where: { id: params.id }, select: { id: true, title: true } });
  if (!project) throw new HttpError(404, "This project no longer exists. Reload the page.");

  for (const slot of PROJECT_MEDIA_SLOTS) {
    const count = items.filter((i) => i.role === slot.role).length;
    if (!slot.multiple && count > 1) throw new HttpError(422, `${slot.label}: only one file can be used here.`);
    if (count > MAX_PER_ROLE) throw new HttpError(422, `${slot.label}: at most ${MAX_PER_ROLE} files.`);
  }
  const ids = [...new Set(items.map((i) => i.mediaId))];
  const files = ids.length ? await db().media.findMany({ where: { id: { in: ids } }, select: { id: true, kind: true, status: true } }) : [];
  const byId = new Map(files.map((f) => [f.id, f]));
  for (const item of items) {
    const f = byId.get(item.mediaId);
    const slot = PROJECT_MEDIA_SLOTS.find((s) => s.role === item.role)!;
    if (!f || f.status !== "ready") throw new HttpError(422, `${slot.label}: a file no longer exists. Choose it again.`);
    if (f.kind !== slot.kind) throw new HttpError(422, `${slot.label}: this place needs ${slot.kind === "video" ? "a video (MP4 or WebM)" : "an image (JPG, PNG or WebP)"}.`);
  }

  await db().$transaction(async (tx) => {
    await tx.projectMedia.deleteMany({ where: { projectId: project.id } });
    if (items.length) {
      await tx.projectMedia.createMany({
        data: items.map((i, index) => ({ projectId: project.id, mediaId: i.mediaId, role: i.role, alt: i.alt, caption: i.caption, focusX: i.focusX, focusY: i.focusY, sortOrder: index })),
      });
    }
  });
  await logActivity(auth.user.id, "update", "projectMedia", project.id, `Updated the images of “${project.title.slice(0, 80)}” (${items.length})`);

  const rows = await db().projectMedia.findMany({ where: { projectId: project.id }, orderBy: { sortOrder: "asc" }, include: { media: true } });
  return { media: rows.map(({ media: file, ...row }) => ({ ...row, file: file.status === "ready" ? publicMedia(file) : null })) };
});
