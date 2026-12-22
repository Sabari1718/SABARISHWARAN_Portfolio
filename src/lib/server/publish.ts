import "server-only";
import { revalidatePath, revalidateTag } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import type { DraftRecords, SiteContent } from "@/lib/content/types";
import { CONTENT_TAG } from "@/lib/content/server";
import { HttpError } from "./auth";
import { db } from "./db";
import { assembleRecords, loadDraftRecords, replaceDraft } from "./records";

/*
 * PUBLISHING
 *
 * The content tables are the draft. Publishing assembles them into one snapshot (PublishedContent, versioned) and
 * expires the public pages' cache, so the next visit renders the new content — no rebuild. "Discard changes"
 * copies the live snapshot's records back into the draft; "Restore" does the same with an older version (the
 * restored draft goes live only when you publish it).
 */

/** JSON with object keys sorted (PostgreSQL's jsonb does not keep key order), undefined dropped. */
function canonical(value: unknown): string {
  const sort = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(sort);
    if (v && typeof v === "object" && !(v instanceof Date)) {
      return Object.fromEntries(
        Object.keys(v as Record<string, unknown>)
          .filter((k) => (v as Record<string, unknown>)[k] !== undefined)
          .sort()
          .map((k) => [k, sort((v as Record<string, unknown>)[k])]),
      );
    }
    return v;
  };
  return JSON.stringify(sort(value));
}
const withoutMeta = (c: SiteContent) => canonical({ ...c, meta: null });

export function expirePublicPages() {
  revalidateTag(CONTENT_TAG, { expire: 0 });
  revalidatePath("/", "layout");
}

export async function publishStatus() {
  const records = await loadDraftRecords();
  const latest = await db().publishedContent.findFirst({
    orderBy: { version: "desc" },
    select: { version: true, publishedAt: true, note: true, content: true, records: true, publishedBy: { select: { name: true } } },
  });
  if (!records) return { hasContent: false, hasChanges: false, latest: null };
  const draft = await assembleRecords(records, { source: "draft", version: 0, publishedAt: null });
  // compare like with like: the live version rebuilt by the same code as the draft (which is what the site shows)
  const live = latest?.records
    ? await assembleRecords(latest.records as unknown as DraftRecords, { source: "published", version: latest.version, publishedAt: null }).catch(() => null)
    : null;
  const hasChanges = !latest || withoutMeta(draft) !== withoutMeta(live ?? (latest.content as unknown as SiteContent));
  return {
    hasContent: true,
    hasChanges,
    latest: latest ? { version: latest.version, publishedAt: latest.publishedAt.toISOString(), note: latest.note, publishedBy: latest.publishedBy?.name ?? null } : null,
  };
}

export async function publish(userId: string, note: string) {
  const row = await db().$transaction(
    async (tx) => {
      const records = await loadDraftRecords(tx);
      if (!records) throw new HttpError(409, "There is nothing to publish yet. Import the current portfolio from the Dashboard first.");
      const last = await tx.publishedContent.findFirst({ orderBy: { version: "desc" }, select: { version: true } });
      const version = (last?.version ?? 0) + 1;
      const publishedAt = new Date();
      const content = await assembleRecords(records, { source: "published", version, publishedAt: publishedAt.toISOString() }, tx);
      return tx.publishedContent.create({
        data: {
          version,
          content: content as unknown as Prisma.InputJsonValue,
          records: records as unknown as Prisma.InputJsonValue,
          note: note.slice(0, 300),
          publishedById: userId,
          publishedAt,
        },
        select: { version: true, publishedAt: true },
      });
    },
    { timeout: 30_000 },
  );
  expirePublicPages();
  return row;
}

async function restoreRecords(version: number | "latest") {
  const row =
    version === "latest"
      ? await db().publishedContent.findFirst({ orderBy: { version: "desc" }, select: { version: true, records: true } })
      : await db().publishedContent.findUnique({ where: { version }, select: { version: true, records: true } });
  if (!row) throw new HttpError(404, version === "latest" ? "Nothing has been published yet, so there is nothing to go back to." : "That version does not exist.");
  const result = await db().$transaction((tx) => replaceDraft(tx, row.records as unknown as DraftRecords), { timeout: 30_000 });
  return { version: row.version, missingMedia: result.missingMedia.length };
}

/** Throws away unpublished edits: the draft becomes the live version again. */
export const discardChanges = () => restoreRecords("latest");

/** Copies an older version into the draft (publish to make it live). */
export const restoreVersion = (version: number) => restoreRecords(version);

export async function listVersions() {
  const rows = await db().publishedContent.findMany({
    orderBy: { version: "desc" },
    take: 50,
    select: { version: true, publishedAt: true, note: true, publishedBy: { select: { name: true } } },
  });
  return rows.map((r) => ({ version: r.version, publishedAt: r.publishedAt.toISOString(), note: r.note, publishedBy: r.publishedBy?.name ?? null }));
}
