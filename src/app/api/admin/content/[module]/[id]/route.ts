import { adminRoute, logActivity, readJson } from "@/lib/server/api";
import { HttpError } from "@/lib/server/auth";
import { deleteItem, requireModule, updateItem } from "@/lib/server/content-ops";

type P = { module: string; id: string };

/** PATCH: { data, updatedAt } — any subset of the module's fields. */
export const PATCH = adminRoute<P>(async ({ request, params, auth }) => {
  const def = requireModule(params.module);
  if (def.kind !== "collection") throw new HttpError(405, "Use PUT on the module to save.");
  const body = (await readJson(request)) as { data?: unknown; updatedAt?: string };
  const item = await updateItem(def, params.id, body.data, body.updatedAt);
  const name = typeof item[def.primary] === "string" ? ` “${String(item[def.primary]).slice(0, 80)}”` : "";
  await logActivity(auth.user.id, "update", def.key, params.id, `Updated ${def.singular}${name}`);
  return { item };
});

export const DELETE = adminRoute<P>(async ({ params, auth }) => {
  const def = requireModule(params.module);
  if (def.kind !== "collection") throw new HttpError(405, "This content cannot be deleted.");
  const row = await deleteItem(def, params.id);
  const name = typeof row[def.primary] === "string" ? ` “${String(row[def.primary]).slice(0, 80)}”` : "";
  await logActivity(auth.user.id, "delete", def.key, params.id, `Deleted ${def.singular}${name}`);
  return { ok: true };
});
