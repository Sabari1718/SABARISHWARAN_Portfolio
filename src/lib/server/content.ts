import "server-only";
import { z } from "zod";
import { isEmail, isMonth, isSafeColor, isSafeUrl, isSlug, type FieldDef, type MediaAccept, type ModuleDef } from "@/lib/admin/modules";
import { isPlayListingUrl, PLAY_URL_MESSAGE, readSegments, segmentsText } from "@/lib/content/project-config";
import type { Prisma } from "@/generated/prisma/client";
import { HttpError } from "./auth";
import { db } from "./db";

/*
 * Server-side validation and writes for every CMS module (definitions: src/lib/admin/modules.ts).
 * Only the fields a module defines can be written; every value is checked here, whatever the browser sent.
 */

type Row = Record<string, unknown> & { updatedAt?: Date };
type Tx = Prisma.TransactionClient;
type Delegate = {
  findMany(args?: unknown): Promise<Row[]>;
  findUnique(args: unknown): Promise<Row | null>;
  findFirst(args?: unknown): Promise<Row | null>;
  create(args: unknown): Promise<Row>;
  update(args: unknown): Promise<Row>;
  updateMany(args: unknown): Promise<{ count: number }>;
  delete(args: unknown): Promise<Row>;
  count(args?: unknown): Promise<number>;
};

export function delegateOf(def: ModuleDef, client: Tx | ReturnType<typeof db> = db()): Delegate {
  return (client as unknown as Record<string, Delegate>)[def.model];
}

export const idFieldOf = (def: ModuleDef) => def.idField ?? "id";

/* ---------------------------------------------------------------- validation */

function typeDefault(f: FieldDef): unknown {
  if (f.default !== undefined) return f.default;
  switch (f.type) {
    case "boolean":
      return false;
    case "number":
      return f.min ?? 0;
    case "list":
    case "tags":
      return [];
    case "media":
      return null;
    case "select":
      return f.options?.[0]?.value ?? "";
    default:
      return "";
  }
}

function fieldSchema(f: FieldDef): z.ZodType {
  const str = (max: number) => z.string({ error: `${f.label} must be text.` }).trim().max(max, `${f.label}: at most ${max} characters.`);
  const optionalOr = (check: (v: string) => boolean, message: string, max: number) =>
    str(max).refine((v) => (v === "" ? !f.required : check(v)), { message: v(f, message) });
  switch (f.type) {
    case "json":
      if (!f.schema) throw new Error(`Field ${f.name} has no schema.`);
      return f.schema;
    case "text":
    case "textarea": {
      const s = str(f.max ?? (f.type === "textarea" ? 5000 : 200));
      return f.required ? s.min(1, `${f.label} is required.`) : s;
    }
    case "slug":
      return str(f.max ?? 60).refine(isSlug, { message: `${f.label}: use lower-case letters, digits and single dashes (e.g. my-project).` });
    case "url":
      return optionalOr(isSafeUrl, "enter a full https:// address, a site path such as /#projects, or mailto:", f.max ?? 2000);
    case "email":
      return optionalOr(isEmail, "enter a valid email address", f.max ?? 200);
    case "color":
      return optionalOr(isSafeColor, "use a colour such as #E50924 or rgba(229, 9, 36, 0.5)", 60);
    case "month":
      return optionalOr(isMonth, "choose a month (YYYY-MM)", 7);
    case "boolean":
      return z.boolean({ error: `${f.label} must be on or off.` });
    case "number":
      return z
        .number({ error: `${f.label} must be a number.` })
        .finite()
        .min(f.min ?? -1e9, `${f.label}: at least ${f.min}.`)
        .max(f.maxValue ?? 1e9, `${f.label}: at most ${f.maxValue}.`);
    case "select": {
      const values = (f.options ?? []).map((o) => o.value);
      return z.string().refine((x) => values.includes(x), { message: `${f.label}: choose one of the options.` });
    }
    case "list":
    case "tags": {
      const itemMax = f.type === "tags" ? 80 : 600;
      return z
        .array(z.string().trim().max(itemMax, `${f.label}: each entry at most ${itemMax} characters.`), { error: `${f.label} must be a list.` })
        .transform((xs) => {
          const out = xs.filter(Boolean);
          if (f.type !== "tags") return out;
          const seen = new Set<string>();
          return out.filter((x) => (seen.has(x.toLowerCase()) ? false : (seen.add(x.toLowerCase()), true)));
        })
        .refine((xs) => xs.length <= (f.max ?? 50), { message: `${f.label}: at most ${f.max ?? 50} entries.` });
    }
    case "media": {
      const id = z.string().regex(/^[a-z0-9]{10,40}$/i, `${f.label}: invalid file reference.`).nullable();
      return f.required ? id.refine((x) => x !== null, { message: `${f.label} is required.` }) : id;
    }
  }
}
const v = (f: FieldDef, message: string) => `${f.label}: ${message}.`;

/** Validates a create (every field, defaults filled) or an update (any subset of fields). */
export function validate(def: ModuleDef, input: unknown, mode: "create" | "update"): Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new HttpError(400, "Expected an object of field values.");
  const shape = Object.fromEntries(def.fields.map((f) => {
    const field = fieldSchema(f);
    return [f.name, def.key === "episodes" && f.type === "number" ? field.refine(Number.isInteger, "Choose a whole percentage.") : field];
  }));
  const schema = z.object(shape).strict();
  if (mode === "create") {
    const filled: Record<string, unknown> = {};
    for (const f of def.fields) filled[f.name] = (input as Record<string, unknown>)[f.name] ?? typeDefault(f);
    for (const k of Object.keys(input)) if (!(k in filled)) filled[k] = (input as Record<string, unknown>)[k];
    return schema.parse(filled) as Record<string, unknown>;
  }
  return schema.partial().parse(input) as Record<string, unknown>;
}

const acceptOk = (accept: MediaAccept | undefined, kind: string) =>
  !accept || accept.split("|").includes(kind as never) || (accept === "image|video" && (kind === "image" || kind === "video"));

/** Media fields must point at a ready file of the right kind. */
export async function checkMedia(def: ModuleDef, data: Record<string, unknown>, client: Tx | ReturnType<typeof db> = db()) {
  const refs = def.fields.filter((f) => f.type === "media" && typeof data[f.name] === "string");
  if (!refs.length) return;
  const ids = refs.map((f) => data[f.name] as string);
  const rows = await client.media.findMany({ where: { id: { in: ids } }, select: { id: true, kind: true, status: true } });
  const byId = new Map(rows.map((m) => [m.id, m]));
  for (const f of refs) {
    const m = byId.get(data[f.name] as string);
    if (!m || m.status !== "ready") throw new HttpError(422, `${f.label}: the file no longer exists. Choose it again.`, { field: f.name });
    if (!acceptOk(f.accept, m.kind)) throw new HttpError(422, `${f.label}: this place needs ${f.accept === "document" ? "a PDF" : f.accept === "image|video" ? "an image or a video" : `an ${f.accept}`}.`, { field: f.name });
  }
}

/** Rules that involve more than one field. `merged` = the row as it will be after the save. */
export function crossFieldRules(def: ModuleDef, merged: Record<string, unknown>, data: Record<string, unknown>) {
  const fail = (field: string, message: string) => {
    throw new HttpError(422, message, { field });
  };
  if (def.key === "experience" || def.key === "education") {
    if (def.key === "experience" && merged.current === true && merged.endDate) data.endDate = merged.endDate = "";
    const start = String(merged.startDate ?? "");
    const end = String(merged.endDate ?? "");
    if (start && end && end < start) fail("endDate", "The end date is before the start date.");
  }
  if (def.key === "projects") {
    // the plain title always matches the coloured title parts (lists, alt text and search use it)
    if ("titleSegments" in data) {
      const text = segmentsText(readSegments(data.titleSegments));
      if (text) data.title = merged.title = text.slice(0, 80);
    } else if ("title" in data) {
      // a renamed title drops coloured parts that spell the old name (otherwise the old name would keep showing)
      const parts = readSegments(merged.titleSegments);
      const words = (v: string) => v.replace(/\s+/g, " ").trim().toLowerCase();
      if (parts.length && words(segmentsText(parts)) !== words(String(data.title ?? ""))) data.titleSegments = merged.titleSegments = [];
    }
    const start = String(merged.startDate ?? "");
    const end = String(merged.completionDate ?? "");
    if (start && end && end < start) fail("completionDate", "The completion date is before the start date.");
    // Google Play: only the app's official listing (the badge and the status link open it)
    const play = String(merged.playStoreUrl ?? "").trim();
    if ("playStoreUrl" in data && play && !isPlayListingUrl(play)) fail("playStoreUrl", PLAY_URL_MESSAGE);
  }
  if (def.key === "seo" && merged.titleTemplate && !String(merged.titleTemplate).includes("%s")) fail("titleTemplate", "The title template must contain %s (where the page title goes).");
  if (def.key === "navItems" && merged.sectionId === "link" && !merged.href) fail("href", "Enter the link for “Another link”.");
  if (def.key === "skillCategories" && merged.placement === "core" && !["core", "orbit-inner", "orbit-outer"].includes(String(merged.key))) {
    fail("key", "In the core stack spotlight the key must be core, orbit-inner or orbit-outer.");
  }
}

/* ---------------------------------------------------------------- reads */

export async function listRows(def: ModuleDef, parentId?: string | null): Promise<Row[]> {
  const where = def.parent ? (parentId ? { [def.parent.field]: parentId } : undefined) : undefined;
  const orderBy = def.orderable ? [{ sortOrder: "asc" }, { [idFieldOf(def)]: "asc" }] : [{ [idFieldOf(def)]: "asc" }];
  return delegateOf(def).findMany({ ...(where ? { where } : {}), orderBy });
}

export async function getSingleton(def: ModuleDef): Promise<Row | null> {
  return delegateOf(def).findUnique({ where: { id: "main" } });
}

/* ---------------------------------------------------------------- writes */

/** Updates a row only if nobody changed it since the editor loaded it (updatedAt matches). */
export async function guardedUpdate(def: ModuleDef, client: Tx, id: string, expected: string | undefined, data: Record<string, unknown>): Promise<Row> {
  const where: Record<string, unknown> = { [idFieldOf(def)]: id };
  if (expected) {
    const at = new Date(expected);
    if (Number.isNaN(at.getTime())) throw new HttpError(400, "Invalid version stamp.");
    where.updatedAt = at;
  }
  const { count } = await delegateOf(def, client).updateMany({ where, data: { ...data, updatedAt: new Date() } });
  if (count === 0) {
    const exists = await delegateOf(def, client).findUnique({ where: { [idFieldOf(def)]: id } });
    if (!exists) throw new HttpError(404, "This item no longer exists. Reload the page.");
    throw new HttpError(409, "This was changed in another tab or session after you opened it. Reload to see the latest version, then make your change again.");
  }
  const row = await delegateOf(def, client).findUnique({ where: { [idFieldOf(def)]: id } });
  if (!row) throw new HttpError(404, "This item no longer exists. Reload the page.");
  return row;
}

export async function nextSortOrder(def: ModuleDef, client: Tx, parent?: { field: string; id: string }): Promise<number> {
  const last = await delegateOf(def, client).findFirst({
    ...(parent ? { where: { [parent.field]: parent.id } } : {}),
    orderBy: { sortOrder: "desc" },
    select: { sortOrder: true },
  });
  return typeof last?.sortOrder === "number" ? last.sortOrder + 1 : 0;
}

/* ---------------------------------------------------------------- media previews for the admin */

/** Adds `_media: { <field>: file | null }` to each row, so the admin can show previews of every media field. */
export async function attachMedia<T extends Row>(def: ModuleDef, rows: T[]): Promise<(T & { _media: Record<string, PublicMediaLite | null> })[]> {
  const fields = def.fields.filter((f) => f.type === "media").map((f) => f.name);
  if (!fields.length) return rows.map((r) => ({ ...r, _media: {} }));
  const ids = [...new Set(rows.flatMap((r) => fields.map((f) => r[f]).filter((x): x is string => typeof x === "string")))];
  const media = ids.length
    ? await db().media.findMany({ where: { id: { in: ids }, status: "ready" }, select: { id: true, kind: true, fileName: true, mimeType: true, width: true, height: true, size: true } })
    : [];
  const byId = new Map(media.map((m) => [m.id, { ...m, url: `/media/${m.id}/${encodeURIComponent(m.fileName)}` }]));
  return rows.map((r) => ({ ...r, _media: Object.fromEntries(fields.map((f) => [f, typeof r[f] === "string" ? (byId.get(r[f] as string) ?? null) : null])) }));
}

export type PublicMediaLite = { id: string; kind: string; fileName: string; mimeType: string; width: number | null; height: number | null; size: number; url: string };
