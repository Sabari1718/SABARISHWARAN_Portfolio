import "server-only";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join, normalize } from "node:path";
import { SEED_PREFIX, seedFiles, seedRecords } from "@/lib/content/seed";
import type { DraftRecords } from "@/lib/content/types";
import { HttpError } from "./auth";
import { db } from "./db";
import { storeBuffer } from "./media";
import { publish } from "./publish";
import { replaceDraft } from "./records";

/*
 * ONE-TIME IMPORT of the original portfolio into the CMS: every image and the resume PDF are uploaded into the
 * media library (the very files in public/), every text/date/link becomes database rows, and version 1 is
 * published — so the public site looks exactly as before, now driven by the database.
 */

async function readPublicFile(path: string, origin: string): Promise<Buffer> {
  const clean = normalize(path).replace(/^([/\\])+/, "");
  if (clean.startsWith("..")) throw new HttpError(400, "Invalid file path.");
  try {
    return await readFile(join(process.cwd(), "public", clean));
  } catch {
    // hosts that do not ship public/ with the server code: fetch the file from the site itself
    const res = await fetch(new URL(`/${clean.replace(/\\/g, "/")}`, origin));
    if (!res.ok) throw new HttpError(500, `Could not read ${clean} (${res.status}).`);
    return Buffer.from(await res.arrayBuffer());
  }
}

/** Replaces every "seed:<path>" reference with the uploaded file's id. */
function mapRefs<T>(value: T, ids: Map<string, string>): T {
  if (typeof value === "string") return (value.startsWith(SEED_PREFIX) ? (ids.get(value) ?? null) : value) as T;
  if (Array.isArray(value)) return value.map((v) => mapRefs(v, ids)) as T;
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, mapRefs(v, ids)])) as T;
  return value;
}

export async function hasContent(): Promise<boolean> {
  return Boolean(await db().profile.findUnique({ where: { id: "main" }, select: { id: true } }));
}

export async function importOriginalPortfolio(userId: string, origin: string, force: boolean) {
  if ((await hasContent()) && !force) {
    throw new HttpError(409, "The CMS already has content. Importing again would replace every module with the original portfolio.");
  }
  const ids = new Map<string, string>();
  for (const file of seedFiles()) {
    const bytes = await readPublicFile(file.path, origin);
    const sha = createHash("sha256").update(bytes).digest("hex");
    const existing = await db().media.findFirst({ where: { sha256: sha, status: "ready" }, select: { id: true } });
    const media =
      existing ??
      (await storeBuffer({
        buffer: bytes,
        fileName: file.path.split("/").pop() ?? file.path,
        source: "import",
        userId,
        kind: file.mimeType === "application/pdf" ? "document" : "image",
      }));
    ids.set(`${SEED_PREFIX}${file.path}`, media.id);
  }
  const records: DraftRecords = mapRefs(seedRecords(), ids);
  await db().$transaction((tx) => replaceDraft(tx, records), { timeout: 60_000 });
  const published = await publish(userId, force ? "Re-imported the original portfolio" : "Imported the original portfolio");
  return { files: ids.size, version: published.version };
}
