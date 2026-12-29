import { db, hasDatabase } from "@/lib/server/db";
import { isAdminRequest } from "@/lib/server/auth";
import type { SiteContent } from "@/lib/content/types";
import { streamRange } from "@/lib/server/media";

/*
 * GET /media/<id>/<file name> — serves an uploaded file from the database. Files never change once uploaded
 * (a replacement is a new file with a new id), so they are cached for a year. Supports byte ranges (video seeking).
 */

const notFound = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });

function contentDisposition(name: string): string {
  const ascii = name.replace(/[^\x20-\x7e]|["\\]/g, "_");
  return `inline; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}

/** Parses a single "bytes=a-b" range. Returns null for no/unsupported range, "invalid" when unsatisfiable. */
function parseRange(header: string | null, size: number): { start: number; end: number } | "invalid" | null {
  if (!header) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m || (m[1] === "" && m[2] === "")) return null;
  let start: number;
  let end: number;
  if (m[1] === "") {
    const suffix = Number(m[2]);
    if (suffix === 0) return "invalid";
    start = Math.max(size - suffix, 0);
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  if (start > end || start >= size) return "invalid";
  return { start, end };
}

async function serve(request: Request, params: Promise<{ id: string; name: string }>, head: boolean): Promise<Response> {
  if (!hasDatabase()) return notFound();
  const { id } = await params;
  if (!/^[a-z0-9]{10,40}$/i.test(id)) return notFound();
  const media = await db().media.findUnique({
    where: { id },
    select: { status: true, mimeType: true, size: true, fileName: true, sha256: true },
  });
  if (!media || media.status !== "ready") return notFound();

  const url = new URL(request.url);
  const pdf = media.mimeType === "application/pdf";
  let filename = media.fileName;
  if (pdf) {
    if (url.searchParams.has("preview")) {
      if (!(await isAdminRequest())) return notFound();
    } else {
      const latest = await db().publishedContent.findFirst({ orderBy: { version: "desc" }, select: { content: true } });
      const resume = (latest?.content as unknown as SiteContent | undefined)?.resume;
      if (!resume?.visible || !resume.url?.startsWith("/media/" + id + "/")) return notFound();
      filename = resume.fileName || filename;
    }
  }

  const etag = `"${media.sha256 || id}"`;
  const headers = new Headers({
    "Content-Type": media.mimeType,
    "Cache-Control": pdf ? "private, no-store" : "public, max-age=31536000, immutable",
    ETag: etag,
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
    "Content-Disposition": contentDisposition(filename),
    "Cross-Origin-Resource-Policy": "same-site",
  });
  if (!pdf && request.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers });

  const range = parseRange(request.headers.get("range"), media.size);
  if (range === "invalid") {
    headers.set("Content-Range", `bytes */${media.size}`);
    return new Response(null, { status: 416, headers });
  }
  const { start, end } = range ?? { start: 0, end: media.size - 1 };
  headers.set("Content-Length", String(end - start + 1));
  if (range) headers.set("Content-Range", `bytes ${start}-${end}/${media.size}`);
  const status = range ? 206 : 200;
  if (head || media.size === 0) return new Response(null, { status, headers });
  return new Response(streamRange(id, start, end), { status, headers });
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string; name: string }> }) {
  return serve(request, params, false);
}

export async function HEAD(request: Request, { params }: { params: Promise<{ id: string; name: string }> }) {
  return serve(request, params, true);
}
