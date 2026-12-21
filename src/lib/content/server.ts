import { withSpecial } from "./special";
import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { draftMode } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { assemble } from "./assemble";
import { resolveSeedMedia, seedRecords } from "./seed";
import type { SiteContent } from "./types";
import { db, hasDatabase } from "@/lib/server/db";
import { isAdminRequest } from "@/lib/server/auth";
import { assembleRecords, loadDraftRecords } from "@/lib/server/records";

/*
 * WHAT THE PUBLIC SITE SHOWS
 *
 *   draft preview (admin signed in + preview on)  → the current draft, assembled live
 *   otherwise                                     → the newest published snapshot (cached; publishing invalidates it)
 *   nothing published yet / no DATABASE_URL       → the built-in portfolio (src/lib/content/seed.ts), unchanged
 */

export const CONTENT_TAG = "site-content";

const seedContent = cache((): SiteContent => assemble(seedRecords(), resolveSeedMedia, { source: "seed", version: 0, publishedAt: null }));

const readPublished = unstable_cache(
  async (): Promise<SiteContent | null> => {
    const row = await db().publishedContent.findFirst({ orderBy: { version: "desc" }, select: { content: true } });
    return row ? withSpecial(row.content as unknown as SiteContent) : null;
  },
  ["sabari-published-content", "special-episode-v2"],
  { tags: [CONTENT_TAG] },
);

async function readDraft(): Promise<SiteContent | null> {
  const records = await loadDraftRecords();
  return records ? assembleRecords(records, { source: "draft", version: 0, publishedAt: null }) : null;
}

function unavailable(error: unknown): SiteContent {
  unstable_rethrow(error); // Next's own control-flow errors (dynamic usage, notFound…) are not database failures
  // Production: fail loudly (a revalidation keeps serving the last good page; a build stops) rather than silently
  // showing old content. Development: keep the site usable while the local database is stopped.
  if (process.env.NODE_ENV === "production") {
    throw new Error("The portfolio content could not be read from the CMS database (check DATABASE_URL).", { cause: error });
  }
  console.warn("[cms] Database unavailable — showing the built-in portfolio content. Start it with `npm run db:start`.");
  return seedContent();
}

/** What a page shows: the draft for a signed-in admin previewing it, otherwise the published content. */
export const getSiteContent = cache(async (): Promise<SiteContent> => {
  if (!hasDatabase()) return seedContent();
  try {
    const draft = await draftMode();
    if (draft.isEnabled && (await isAdminRequest())) {
      const preview = await readDraft();
      if (preview) return preview;
    }
    return (await readPublished()) ?? seedContent();
  } catch (error) {
    return unavailable(error);
  }
});

/** The published content only, for code that runs without a visitor's request (static params, sitemap, manifest, images). */
export const getPublishedSiteContent = cache(async (): Promise<SiteContent> => {
  if (!hasDatabase()) return seedContent();
  try {
    return (await readPublished()) ?? seedContent();
  } catch (error) {
    return unavailable(error);
  }
});

/** The built-in portfolio content (used by the admin's "Import" and by tests). */
export function getSeedContent(): SiteContent {
  return seedContent();
}
