import { adminRoute, logActivity, readJson } from "@/lib/server/api";
import { HttpError } from "@/lib/server/auth";
import { validate } from "@/lib/server/content";
import { db } from "@/lib/server/db";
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

/**
 * PUT (section headings only): saves one heading row by its key, creating it the first time — used by the settings
 * cards on the About, Education, Experience and Profile pages (e.g. "story-so-far", "about_profile_card").
 * Body: { data: { eyebrow?, title?, accent?, subtitle?, description? } } or the same fields at the top level.
 */
export const PUT = adminRoute<P>(async ({ request, params, auth }) => {
  const def = requireModule(params.module);
  if (def.key !== "sections") throw new HttpError(405, "Use PATCH to save this item.");
  const key = params.id;
  if (!/^[a-z0-9][a-z0-9_-]{0,59}$/.test(key)) throw new HttpError(400, "Invalid section key.");
  const body = (await readJson(request)) as Record<string, unknown>;
  const input = body && typeof body.data === "object" && body.data ? body.data : Object.fromEntries(Object.entries(body ?? {}).filter(([k]) => k !== "updatedAt"));
  const data = validate(def, input, "update");
  const existing = await db().sectionContent.findUnique({ where: { key } });
  const item = existing
    ? await db().sectionContent.update({ where: { key }, data })
    : await db().sectionContent.create({ data: { key, title: String(data.title ?? "") || key, ...data } });
  await logActivity(auth.user.id, existing ? "update" : "create", def.key, key, `Saved section settings “${key}”`);
  return { item };
});
