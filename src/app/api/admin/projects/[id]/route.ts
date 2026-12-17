import { adminRoute } from "@/lib/server/api";
import { HttpError } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { publicMedia } from "@/lib/server/media";

/** GET — one project with its technologies and its own images (each with the file's details). */
export const GET = adminRoute<{ id: string }>(async ({ params }) => {
  const project = await db().project.findUnique({
    where: { id: params.id },
    include: {
      technologies: { orderBy: { sortOrder: "asc" }, select: { name: true } },
      media: { orderBy: { sortOrder: "asc" }, include: { media: true } },
    },
  });
  if (!project) throw new HttpError(404, "This project no longer exists.");
  const { technologies, media, ...item } = project;
  return {
    item: { ...item, technologies: technologies.map((t) => t.name) },
    media: media.map(({ media: file, ...row }) => ({ ...row, file: file.status === "ready" ? publicMedia(file) : null })),
  };
});
