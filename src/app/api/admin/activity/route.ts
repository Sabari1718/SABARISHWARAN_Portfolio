import { adminRoute } from "@/lib/server/api";
import { db } from "@/lib/server/db";

/** GET ?take=n — the latest admin actions. */
export const GET = adminRoute(async ({ request }) => {
  const take = Math.min(Math.max(Number(new URL(request.url).searchParams.get("take") ?? 100) || 100, 1), 300);
  const rows = await db().adminActivityLog.findMany({ orderBy: { createdAt: "desc" }, take, include: { user: { select: { name: true } } } });
  return { items: rows.map((r) => ({ id: r.id, action: r.action, entity: r.entity, entityId: r.entityId, summary: r.summary, createdAt: r.createdAt.toISOString(), user: r.user?.name ?? null })) };
});
