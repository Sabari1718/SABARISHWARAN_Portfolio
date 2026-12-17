import { adminRoute } from "@/lib/server/api";
import { db } from "@/lib/server/db";

/** GET — projects for the list view: technologies, image counts and a preview image. */
export const GET = adminRoute(async () => {
  const rows = await db().project.findMany({
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    include: {
      technologies: { orderBy: { sortOrder: "asc" }, select: { name: true } },
      media: { orderBy: { sortOrder: "asc" }, select: { role: true, media: { select: { id: true, fileName: true, status: true } } } },
    },
  });
  const pick = (media: (typeof rows)[number]["media"]) =>
    ["thumbnail", "art", "banner", "gallery", "logo", "mobile", "desktop"].map((role) => media.find((m) => m.role === role && m.media.status === "ready")).find(Boolean)?.media ?? null;
  return {
    items: rows.map(({ technologies, media, ...p }) => {
      const preview = pick(media);
      return {
        ...p,
        technologies: technologies.map((t) => t.name),
        imageCount: media.length,
        preview: preview ? `/media/${preview.id}/${encodeURIComponent(preview.fileName)}` : null,
      };
    }),
  };
});
