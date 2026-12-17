import "server-only";
import type { ModuleDef } from "@/lib/admin/modules";
import { getModule } from "@/lib/admin/modules";
import { HttpError } from "./auth";
import { checkMedia, crossFieldRules, delegateOf, guardedUpdate, idFieldOf, nextSortOrder, validate } from "./content";
import { db } from "./db";

/*
 * Create / update / delete / reorder / duplicate for every CMS module, with each module's own rules:
 *   - profile cards: each card owns the image slot "profile:<key>"; the last shown card cannot be hidden or deleted
 *   - image slots: built-in slots (used by the site) cannot be deleted
 *   - projects: technologies are rows of their own; the URL slug must be unique; images belong to one project
 *   - child rows (skills, project images) must belong to an existing parent
 */

type Row = Record<string, unknown>;

export function requireModule(key: string): ModuleDef {
  const def = getModule(key);
  if (!def) throw new HttpError(404, "Unknown content module.");
  return def;
}

/** Splits off fields that are not columns of the table. */
function splitVirtual(def: ModuleDef, data: Row): { columns: Row; technologies?: string[] } {
  if (def.key !== "projects" || !("technologies" in data)) return { columns: data };
  const { technologies, ...columns } = data;
  return { columns, technologies: technologies as string[] };
}

async function assertUniqueSlug(slug: unknown, exceptId?: string) {
  if (typeof slug !== "string") return;
  const other = await db().project.findUnique({ where: { slug }, select: { id: true } });
  if (other && other.id !== exceptId) throw new HttpError(409, "Another project already uses this URL slug.", { field: "slug" });
}

async function assertUniqueCategory(placement: unknown, key: unknown, exceptId?: string) {
  if (typeof placement !== "string" || typeof key !== "string") return;
  const other = await db().skillCategory.findUnique({ where: { placement_key: { placement, key } }, select: { id: true } });
  if (other && other.id !== exceptId) throw new HttpError(409, "This section already has a category with that key.", { field: "key" });
}

/* ---------------------------------------------------------------- singleton */

export async function updateSingleton(def: ModuleDef, input: unknown, expected: string | undefined) {
  const data = validate(def, input, "update");
  const current = await delegateOf(def).findUnique({ where: { id: "main" } });
  if (!current) throw new HttpError(409, "There is no content yet. Import the current portfolio from the Dashboard first.");
  crossFieldRules(def, { ...current, ...data }, data);
  await checkMedia(def, data);
  return db().$transaction((tx) => guardedUpdate(def, tx, "main", expected, data));
}

/* ---------------------------------------------------------------- collection */

export async function createItem(def: ModuleDef, input: unknown, parentId: string | null) {
  if (!def.creatable) throw new HttpError(405, `${def.title}: items cannot be added here.`);
  const data = validate(def, input, "create");
  crossFieldRules(def, data, data);
  await checkMedia(def, data);
  const { columns, technologies } = splitVirtual(def, data);

  if (def.parent) {
    if (!parentId) throw new HttpError(400, "Missing parent item.");
    const parentDef = requireModule(def.parent.module);
    const parent = await delegateOf(parentDef).findUnique({ where: { id: parentId }, select: { id: true } });
    if (!parent) throw new HttpError(404, "The parent item no longer exists. Reload the page.");
    columns[def.parent.field] = parentId;
  }
  if (def.key === "projects") await assertUniqueSlug(columns.slug);
  if (def.key === "skillCategories") await assertUniqueCategory(columns.placement, columns.key);
  if (def.key === "viewers") {
    const taken = await db().profileSelection.findUnique({ where: { key: String(columns.key) }, select: { id: true } });
    if (taken) throw new HttpError(409, "Another profile card already uses this key.", { field: "key" });
  }
  if (def.key === "images") {
    const taken = await db().profileImage.findUnique({ where: { key: String(columns.key) }, select: { id: true } });
    if (taken) throw new HttpError(409, "Another image slot already uses this key.", { field: "key" });
    columns.builtIn = false;
  }

  return db().$transaction(async (tx) => {
    if (def.orderable) columns.sortOrder = await nextSortOrder(def, tx, def.parent && parentId ? { field: def.parent.field, id: parentId } : undefined);
    const row = await delegateOf(def, tx).create({ data: columns });
    if (def.key === "projects" && technologies?.length) {
      await tx.projectTechnology.createMany({ data: technologies.map((name, i) => ({ projectId: String(row.id), name, sortOrder: i })) });
    }
    if (def.key === "viewers") {
      const key = `profile:${row.key}`;
      const slot = await tx.profileImage.findUnique({ where: { key }, select: { id: true } });
      if (!slot) {
        await tx.profileImage.create({
          data: {
            key,
            label: `Profile card — ${row.name}`,
            description: "The photo on this “Who’s exploring?” card. Without one, the card shows its artwork.",
            alt: `{name}`,
            focusX: 50,
            focusY: 30,
            builtIn: false,
            sortOrder: await nextSortOrder(requireModule("images"), tx),
          },
        });
      }
    }
    return row;
  });
}

export async function updateItem(def: ModuleDef, id: string, input: unknown, expected: string | undefined) {
  const idField = idFieldOf(def);
  const current = await delegateOf(def).findUnique({ where: { [idField]: id } });
  if (!current) throw new HttpError(404, "This item no longer exists. Reload the page.");
  const data = validate(def, input, "update");
  for (const f of def.fields) {
    if (f.fixed && f.name in data && data[f.name] !== current[f.name]) throw new HttpError(422, `${f.label} cannot be changed after the item is created.`, { field: f.name });
  }
  const merged = { ...current, ...data };
  crossFieldRules(def, merged, data);
  await checkMedia(def, data);
  const { columns, technologies } = splitVirtual(def, data);

  if (def.key === "projects" && "slug" in columns) await assertUniqueSlug(columns.slug, id);
  if (def.key === "skillCategories" && ("key" in columns || "placement" in columns)) await assertUniqueCategory(merged.placement, merged.key, id);
  if (def.key === "viewers" && current.enabled === true && columns.enabled === false) {
    const others = await db().profileSelection.count({ where: { enabled: true, NOT: { id } } });
    if (others === 0) throw new HttpError(409, "At least one profile card must stay shown.", { field: "enabled" });
  }

  return db().$transaction(async (tx) => {
    const row = await guardedUpdate(def, tx, id, expected, columns);
    if (def.key === "projects" && technologies) {
      await tx.projectTechnology.deleteMany({ where: { projectId: id } });
      if (technologies.length) await tx.projectTechnology.createMany({ data: technologies.map((name, i) => ({ projectId: id, name, sortOrder: i })) });
    }
    return row;
  });
}

export async function deleteItem(def: ModuleDef, id: string) {
  if (!def.deletable) throw new HttpError(405, `${def.title}: items cannot be deleted.`);
  const idField = idFieldOf(def);
  const row = await delegateOf(def).findUnique({ where: { [idField]: id } });
  if (!row) throw new HttpError(404, "This item no longer exists. Reload the page.");

  if (def.key === "images") {
    if (row.builtIn) throw new HttpError(409, "This slot is used by the site and can’t be deleted. You can remove its image instead.");
    if (String(row.key).startsWith("profile:")) throw new HttpError(409, "This slot belongs to a profile card. Delete the card in Profile Selection instead.");
  }
  if (def.key === "viewers" && row.enabled === true) {
    const others = await db().profileSelection.count({ where: { enabled: true, NOT: { id } } });
    if (others === 0) throw new HttpError(409, "At least one profile card must stay shown, so the last one can’t be deleted.");
  }
  if (def.key === "skillCategories") {
    // skills of the category are removed with it (database cascade)
  }

  await db().$transaction(async (tx) => {
    await delegateOf(def, tx).delete({ where: { [idField]: id } });
    if (def.key === "viewers") await tx.profileImage.deleteMany({ where: { key: `profile:${row.key}` } });
  });
  return row;
}

export async function reorderItems(def: ModuleDef, ids: unknown, parentId: string | null) {
  if (!def.orderable) throw new HttpError(405, `${def.title} cannot be reordered.`);
  if (!Array.isArray(ids) || ids.some((x) => typeof x !== "string") || ids.length > 500) throw new HttpError(400, "Expected a list of item ids.");
  const where = def.parent ? { [def.parent.field]: parentId ?? "" } : {};
  const rows = await delegateOf(def).findMany({ where, select: { id: true } });
  const existing = new Set(rows.map((r) => String(r.id)));
  if (ids.length !== existing.size || ids.some((x) => !existing.has(x)) || new Set(ids).size !== ids.length) {
    throw new HttpError(409, "The list changed since you loaded it. Reload and try again.");
  }
  await db().$transaction(async (tx) => {
    for (const [i, id] of (ids as string[]).entries()) await delegateOf(def, tx).update({ where: { id }, data: { sortOrder: i } });
  });
}

export async function duplicateItem(def: ModuleDef, id: string) {
  if (!def.duplicable) throw new HttpError(405, `${def.title}: items cannot be duplicated.`);
  const source = await delegateOf(def).findUnique({ where: { id } });
  if (!source) throw new HttpError(404, "This item no longer exists. Reload the page.");

  const copy: Row = {};
  for (const f of def.fields) if (f.name !== "technologies") copy[f.name] = source[f.name];
  if (def.parent) copy[def.parent.field] = source[def.parent.field];
  const primary = String(copy[def.primary] ?? "");
  copy[def.primary] = `${primary} (copy)`.slice(0, 160);
  if (def.toggle) copy[def.toggle] = false; // hidden until you have edited it
  if ("featured" in copy) copy.featured = false;

  if (def.key === "projects") {
    const base = `${String(source.slug)}-copy`.slice(0, 54);
    let slug = base;
    for (let n = 2; await db().project.findUnique({ where: { slug }, select: { id: true } }); n++) slug = `${base}-${n}`;
    copy.slug = slug;
  }

  return db().$transaction(async (tx) => {
    if (def.orderable) copy.sortOrder = await nextSortOrder(def, tx, def.parent ? { field: def.parent.field, id: String(source[def.parent.field]) } : undefined);
    const row = await delegateOf(def, tx).create({ data: copy });
    if (def.key === "projects") {
      // the copy gets its own rows pointing at the same (immutable) files; replacing one later never affects the original
      const [techs, media] = await Promise.all([
        tx.projectTechnology.findMany({ where: { projectId: id }, orderBy: { sortOrder: "asc" } }),
        tx.projectMedia.findMany({ where: { projectId: id }, orderBy: { sortOrder: "asc" } }),
      ]);
      const newId = String(row.id);
      if (techs.length) await tx.projectTechnology.createMany({ data: techs.map((t) => ({ projectId: newId, name: t.name, sortOrder: t.sortOrder })) });
      if (media.length) {
        await tx.projectMedia.createMany({
          data: media.map((m) => ({ projectId: newId, mediaId: m.mediaId, role: m.role, alt: m.alt, caption: m.caption, sortOrder: m.sortOrder })),
        });
      }
    }
    return row;
  });
}
