import { adminRoute, logActivity, readJson } from "@/lib/server/api";
import { HttpError } from "@/lib/server/auth";
import { attachMedia, getSingleton, listRows } from "@/lib/server/content";
import { createItem, requireModule, updateSingleton } from "@/lib/server/content-ops";

type P = { module: string };

/** GET: the singleton row, or the collection's rows (?parent=<id> for child collections). */
export const GET = adminRoute<P>(async ({ request, params }) => {
  const def = requireModule(params.module);
  if (def.kind === "singleton") {
    const item = await getSingleton(def);
    return { item: item ? (await attachMedia(def, [item]))[0] : null };
  }
  const parent = new URL(request.url).searchParams.get("parent");
  return { items: await attachMedia(def, await listRows(def, parent)) };
});

/** PUT (singletons): { data, updatedAt } — saves only if nobody changed it meanwhile. */
export const PUT = adminRoute<P>(async ({ request, params, auth }) => {
  const def = requireModule(params.module);
  if (def.kind !== "singleton") throw new HttpError(405, "Use POST to add an item.");
  const body = (await readJson(request)) as { data?: unknown; updatedAt?: string };
  const item = await updateSingleton(def, body.data, body.updatedAt);
  await logActivity(auth.user.id, "update", def.key, "main", `Updated ${def.title}`);
  return { item };
});

/** POST (collections): { data, parentId? } — adds an item at the end. */
export const POST = adminRoute<P>(async ({ request, params, auth }) => {
  const def = requireModule(params.module);
  if (def.kind !== "collection") throw new HttpError(405, "Use PUT to save.");
  const body = (await readJson(request)) as { data?: unknown; parentId?: string };
  const item = await createItem(def, body.data, typeof body.parentId === "string" ? body.parentId : null);
  const name = typeof item[def.primary] === "string" ? ` “${String(item[def.primary]).slice(0, 80)}”` : "";
  await logActivity(auth.user.id, "create", def.key, String(item.id ?? ""), `Added ${def.singular}${name}`);
  return { item };
});
