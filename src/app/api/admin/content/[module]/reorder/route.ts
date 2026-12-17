import { adminRoute, logActivity, readJson } from "@/lib/server/api";
import { reorderItems, requireModule } from "@/lib/server/content-ops";

/** POST { ids: [...in the new order], parentId? } */
export const POST = adminRoute<{ module: string }>(async ({ request, params, auth }) => {
  const def = requireModule(params.module);
  const body = (await readJson(request)) as { ids?: unknown; parentId?: string };
  await reorderItems(def, body.ids, typeof body.parentId === "string" ? body.parentId : null);
  await logActivity(auth.user.id, "reorder", def.key, null, `Reordered ${def.title}`);
  return { ok: true };
});
