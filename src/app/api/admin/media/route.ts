import { adminRoute } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { publicMedia } from "@/lib/server/media";

const USAGE_KEYS = [
  "slotImages",
  "slotMobileImages",
  "introBackgrounds",
  "viewerBackgrounds",
  "heroBackgrounds",
  "navLogos",
  "experienceLogos",
  "educationLogos",
  "educationImages",
  "episodePosters",
  "episodeDetails",
  "projectMedia",
  "certificationImages",
  "resumes",
  "socialIcons",
  "siteLogos",
  "siteFavicons",
  "siteDefaultImages",
  "seoImages",
] as const;

/** GET ?kind=image|video|document&q=text&sort=newest|oldest|name|size — the media library (ready files). */
export const GET = adminRoute(async ({ request }) => {
  const url = new URL(request.url);
  const kind = url.searchParams.get("kind");
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 100);
  const sort = url.searchParams.get("sort") ?? "newest";
  const orderBy =
    sort === "oldest" ? { createdAt: "asc" as const } : sort === "name" ? { fileName: "asc" as const } : sort === "size" ? { size: "desc" as const } : { createdAt: "desc" as const };
  const rows = await db().media.findMany({
    where: {
      status: "ready",
      ...(kind === "image" || kind === "video" || kind === "document" ? { kind } : {}),
      ...(q ? { OR: [{ fileName: { contains: q, mode: "insensitive" as const } }, { alt: { contains: q, mode: "insensitive" as const } }] } : {}),
    },
    orderBy,
    take: 500,
    select: {
      id: true,
      kind: true,
      fileName: true,
      mimeType: true,
      size: true,
      width: true,
      height: true,
      alt: true,
      blurDataUrl: true,
      createdAt: true,
      source: true,
      _count: { select: Object.fromEntries(USAGE_KEYS.map((k) => [k, true])) as Record<(typeof USAGE_KEYS)[number], true> },
    },
  });
  const latest = await db().publishedContent.findFirst({ orderBy: { version: "desc" }, select: { content: true } });
  const live = latest ? JSON.stringify(latest.content) : "";
  return {
    items: rows.map((m) => ({
      ...publicMedia(m),
      uses: Object.values(m._count as Record<string, number>).reduce((a, b) => a + b, 0),
      live: live.includes(m.id),
    })),
  };
});
