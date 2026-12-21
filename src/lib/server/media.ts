import "server-only";
import { createHash } from "node:crypto";
import sharp from "sharp";
import type { Media } from "@/generated/prisma/client";
import { db } from "./db";
import { HttpError } from "./auth";

/*
 * MEDIA STORAGE
 *
 * Uploaded files live in PostgreSQL (Media = metadata, MediaChunk = the bytes in ≤2 MB pieces), so images, videos
 * and PDFs persist with the content and survive redeploys — nothing is kept on the server's temporary disk.
 *
 * An upload arrives in chunks (one request per 2 MB, so it fits every host's request-size limit and the browser
 * can show real progress). On "complete" the server checks the real file type from its first bytes (never the
 * name or the browser's claim), reads image dimensions, removes camera metadata (EXIF/GPS) by re-encoding when
 * present, makes a tiny blurred placeholder, and only then marks the file ready. Files are immutable: replacing a
 * picture uploads a new file, so nothing else that uses the old one changes.
 */

export const CHUNK_SIZE = 2 * 1024 * 1024;
const MAX_PIXELS = 60_000_000;
const PENDING_TTL_MS = 24 * 60 * 60 * 1000;

export type MediaKind = "image" | "video" | "document";

export const UPLOAD_RULES: Record<MediaKind, { types: Record<string, string[]>; maxBytes: number; label: string }> = {
  image: { types: { "image/jpeg": ["jpg", "jpeg"], "image/png": ["png"], "image/webp": ["webp"] }, maxBytes: 15 * 1024 * 1024, label: "JPG, PNG or WebP" },
  video: { types: { "video/mp4": ["mp4"], "video/webm": ["webm"] }, maxBytes: 40 * 1024 * 1024, label: "MP4 or WebM" },
  document: { types: { "application/pdf": ["pdf"] }, maxBytes: 10 * 1024 * 1024, label: "PDF" },
};

const MB = (n: number) => `${Math.round(n / 1024 / 1024)} MB`;

export function kindOfMime(mime: string): MediaKind | null {
  for (const kind of Object.keys(UPLOAD_RULES) as MediaKind[]) if (mime in UPLOAD_RULES[kind].types) return kind;
  return null;
}

/** The real type of a file, from its first bytes. */
export function sniff(buf: Buffer): string | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.length >= 12 && buf.toString("latin1", 0, 4) === "RIFF" && buf.toString("latin1", 8, 12) === "WEBP") return "image/webp";
  if (buf.length >= 5 && buf.toString("latin1", 0, 5) === "%PDF-") return "application/pdf";
  if (buf.length >= 12 && buf.toString("latin1", 4, 8) === "ftyp") return "video/mp4";
  if (buf.length >= 4 && buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return "video/webm";
  return null;
}

/** A safe file name: letters, digits, dot, dash and underscore only, with the extension of its real type. */
export function safeFileName(name: string, mime: string): string {
  const ext = Object.values(UPLOAD_RULES).find((r) => mime in r.types)?.types[mime][0] ?? "bin";
  const base =
    name
      .replace(/\.[^.]*$/, "")
      .normalize("NFKD")
      .replace(/[^\w.-]+/g, "-")
      .replace(/-{2,}/g, "-")
      .replace(/^[-.]+|[-.]+$/g, "")
      .slice(0, 80) || "file";
  return `${base}.${ext}`;
}

export function publicMedia(m: Pick<Media, "id" | "kind" | "fileName" | "mimeType" | "size" | "width" | "height" | "alt" | "blurDataUrl" | "createdAt" | "source">) {
  return {
    id: m.id,
    kind: m.kind as MediaKind,
    fileName: m.fileName,
    mimeType: m.mimeType,
    size: m.size,
    width: m.width,
    height: m.height,
    alt: m.alt,
    source: m.source,
    blurDataUrl: m.blurDataUrl,
    createdAt: m.createdAt.toISOString(),
    url: `/media/${m.id}/${encodeURIComponent(m.fileName)}`,
  };
}
export type PublicMedia = ReturnType<typeof publicMedia>;

/* ---------------------------------------------------------------- processing */

type ImageMetadata = Awaited<ReturnType<ReturnType<typeof sharp>["metadata"]>>;
type Processed = { buffer: Buffer; mimeType: string; kind: MediaKind; width: number | null; height: number | null; blurDataUrl: string | null; sha256: string };

async function processFile(input: Buffer, expectedKind?: MediaKind): Promise<Processed> {
  const mimeType = sniff(input);
  const kind = mimeType ? kindOfMime(mimeType) : null;
  if (!mimeType || !kind) throw new HttpError(415, "This file type is not allowed. Use JPG, PNG or WebP for images, MP4 or WebM for video, PDF for documents.");
  if (expectedKind && kind !== expectedKind) throw new HttpError(415, `Expected ${UPLOAD_RULES[expectedKind].label}, but the file is a different type.`);
  if (input.length > UPLOAD_RULES[kind].maxBytes) throw new HttpError(413, `The file is larger than ${MB(UPLOAD_RULES[kind].maxBytes)}.`);

  let buffer = input;
  let width: number | null = null;
  let height: number | null = null;
  let blurDataUrl: string | null = null;

  if (kind === "image") {
    let meta: ImageMetadata;
    try {
      meta = await sharp(buffer, { limitInputPixels: MAX_PIXELS }).metadata();
    } catch {
      throw new HttpError(422, "The image could not be read — it may be damaged or too large (max 60 megapixels).");
    }
    const format = meta.format === "jpeg" ? "image/jpeg" : meta.format === "png" ? "image/png" : meta.format === "webp" ? "image/webp" : null;
    if (format !== mimeType) throw new HttpError(415, "The image content does not match a JPG, PNG or WebP file.");
    // camera metadata (EXIF incl. GPS position, XMP, IPTC) is removed by re-encoding; rotation is applied first
    const hasPrivateMetadata = Boolean(meta.exif || meta.xmp || meta.iptc) || (meta.orientation !== undefined && meta.orientation !== 1);
    if (hasPrivateMetadata) {
      const pipeline = sharp(buffer, { limitInputPixels: MAX_PIXELS }).rotate().keepIccProfile();
      buffer =
        mimeType === "image/jpeg"
          ? await pipeline.jpeg({ quality: 95, mozjpeg: true, chromaSubsampling: "4:4:4" }).toBuffer()
          : mimeType === "image/png"
            ? await pipeline.png({ compressionLevel: 9 }).toBuffer()
            : await pipeline.webp({ quality: 95 }).toBuffer();
      meta = await sharp(buffer).metadata();
    }
    width = meta.width ?? null;
    height = meta.height ?? null;
    if (!width || !height) throw new HttpError(422, "The image has no readable dimensions.");
    const tiny = await sharp(buffer, { limitInputPixels: MAX_PIXELS }).resize(16, 16, { fit: "inside" }).webp({ quality: 45 }).toBuffer();
    blurDataUrl = `data:image/webp;base64,${tiny.toString("base64")}`;
  }

  if (kind === "document" && !buffer.subarray(Math.max(0, buffer.length - 2048)).toString("latin1").includes("%%EOF")) {
    throw new HttpError(422, "The PDF looks incomplete or damaged. Export it again and retry.");
  }

  return { buffer, mimeType, kind, width, height, blurDataUrl, sha256: createHash("sha256").update(buffer).digest("hex") };
}

function chunksOf(buffer: Buffer): Buffer[] {
  const out: Buffer[] = [];
  for (let i = 0; i < buffer.length; i += CHUNK_SIZE) out.push(buffer.subarray(i, i + CHUNK_SIZE));
  return out.length ? out : [Buffer.alloc(0)];
}

/* ---------------------------------------------------------------- chunked upload */

export async function startUpload(input: { fileName: string; mimeType: string; size: number; kind?: MediaKind; userId: string }) {
  const kind = kindOfMime(input.mimeType);
  if (!kind) throw new HttpError(415, "This file type is not allowed. Use JPG, PNG or WebP for images, MP4 or WebM for video, PDF for documents.");
  if (input.kind && input.kind !== kind) throw new HttpError(415, `This place needs ${UPLOAD_RULES[input.kind].label}.`);
  const ext = input.fileName.split(".").pop()?.toLowerCase() ?? "";
  if (!UPLOAD_RULES[kind].types[input.mimeType].includes(ext)) throw new HttpError(415, `The file name must end in .${UPLOAD_RULES[kind].types[input.mimeType].join(" or .")}.`);
  if (!Number.isInteger(input.size) || input.size <= 0) throw new HttpError(400, "The file is empty.");
  if (input.size > UPLOAD_RULES[kind].maxBytes) throw new HttpError(413, `The file is ${MB(input.size)}; the limit for ${kind === "document" ? "PDFs" : `${kind}s`} is ${MB(UPLOAD_RULES[kind].maxBytes)}.`);

  // abandoned uploads (a closed tab mid-upload) are cleaned up here
  await db().media.deleteMany({ where: { status: "pending", createdAt: { lt: new Date(Date.now() - PENDING_TTL_MS) } } });

  const media = await db().media.create({
    data: {
      kind,
      fileName: safeFileName(input.fileName, input.mimeType),
      mimeType: input.mimeType,
      size: input.size,
      status: "pending",
      chunkCount: Math.ceil(input.size / CHUNK_SIZE),
      uploadedById: input.userId,
    },
  });
  return { id: media.id, chunkSize: CHUNK_SIZE, chunkCount: media.chunkCount };
}

export async function putChunk(id: string, index: number, data: Buffer) {
  const media = await db().media.findUnique({ where: { id }, select: { status: true, size: true, chunkCount: true } });
  if (!media || media.status !== "pending") throw new HttpError(404, "This upload no longer exists. Start it again.");
  if (!Number.isInteger(index) || index < 0 || index >= media.chunkCount) throw new HttpError(400, "Invalid chunk number.");
  const expected = index < media.chunkCount - 1 ? CHUNK_SIZE : media.size - CHUNK_SIZE * (media.chunkCount - 1);
  if (data.length !== expected) throw new HttpError(400, `Chunk ${index + 1} has the wrong size (${data.length} instead of ${expected} bytes).`);
  await db().mediaChunk.upsert({
    where: { mediaId_index: { mediaId: id, index } },
    create: { mediaId: id, index, data: new Uint8Array(data) },
    update: { data: new Uint8Array(data) },
  });
}

export async function completeUpload(id: string, opts: { alt?: string; kind?: MediaKind } = {}) {
  const media = await db().media.findUnique({ where: { id } });
  if (!media || media.status !== "pending") throw new HttpError(404, "This upload no longer exists. Start it again.");
  const chunks = await db().mediaChunk.findMany({ where: { mediaId: id }, orderBy: { index: "asc" } });
  if (chunks.length !== media.chunkCount || chunks.some((c, i) => c.index !== i)) throw new HttpError(400, "Some parts of the file are missing. Retry the upload.");
  const input = Buffer.concat(chunks.map((c) => Buffer.from(c.data)));
  if (input.length !== media.size) throw new HttpError(400, "The uploaded file is incomplete. Retry the upload.");

  let processed: Processed;
  try {
    processed = await processFile(input, opts.kind ?? (media.kind as MediaKind));
  } catch (error) {
    await db().media.delete({ where: { id } }).catch(() => undefined);
    throw error;
  }

  const changed = !processed.buffer.equals(input);
  const parts = changed ? chunksOf(processed.buffer) : null;
  const ready = await db().$transaction(async (tx) => {
    if (parts) {
      await tx.mediaChunk.deleteMany({ where: { mediaId: id } });
      for (const [index, data] of parts.entries()) await tx.mediaChunk.create({ data: { mediaId: id, index, data: new Uint8Array(data) } });
    }
    return tx.media.update({
      where: { id },
      data: {
        status: "ready",
        kind: processed.kind,
        mimeType: processed.mimeType,
        fileName: safeFileName(media.fileName, processed.mimeType),
        size: processed.buffer.length,
        chunkCount: parts ? parts.length : media.chunkCount,
        width: processed.width,
        height: processed.height,
        blurDataUrl: processed.blurDataUrl,
        sha256: processed.sha256,
        alt: (opts.alt ?? "").slice(0, 300),
      },
    });
  });
  return ready;
}

/** Stores a file that is already in memory (built-in portfolio import, crops). */
export async function storeBuffer(input: { buffer: Buffer; fileName: string; alt?: string; source: string; userId?: string | null; kind?: MediaKind }) {
  const p = await processFile(input.buffer, input.kind);
  const parts = chunksOf(p.buffer);
  return db().$transaction(async (tx) => {
    const media = await tx.media.create({
      data: {
        kind: p.kind,
        fileName: safeFileName(input.fileName, p.mimeType),
        mimeType: p.mimeType,
        size: p.buffer.length,
        width: p.width,
        height: p.height,
        blurDataUrl: p.blurDataUrl,
        sha256: p.sha256,
        alt: (input.alt ?? "").slice(0, 300),
        status: "pending",
        chunkCount: parts.length,
        source: input.source,
        uploadedById: input.userId ?? null,
      },
    });
    for (const [index, data] of parts.entries()) await tx.mediaChunk.create({ data: { mediaId: media.id, index, data: new Uint8Array(data) } });
    return tx.media.update({ where: { id: media.id }, data: { status: "ready" } });
  });
}

/* ---------------------------------------------------------------- reading */

export async function readMediaBytes(id: string): Promise<{ media: Media; bytes: Buffer } | null> {
  const media = await db().media.findUnique({ where: { id } });
  if (!media || media.status !== "ready") return null;
  const chunks = await db().mediaChunk.findMany({ where: { mediaId: id }, orderBy: { index: "asc" } });
  return { media, bytes: Buffer.concat(chunks.map((c) => Buffer.from(c.data))) };
}

/** Streams bytes [start, end] (inclusive) of a ready file, one chunk at a time. */
export function streamRange(id: string, start: number, end: number): ReadableStream<Uint8Array> {
  let index = Math.floor(start / CHUNK_SIZE);
  const last = Math.floor(end / CHUNK_SIZE);
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (index > last) return controller.close();
      try {
        const chunk = await db().mediaChunk.findUnique({ where: { mediaId_index: { mediaId: id, index } }, select: { data: true } });
        if (!chunk) throw new Error(`Missing chunk ${index} of media ${id}`);
        const base = index * CHUNK_SIZE;
        const from = Math.max(start - base, 0);
        const to = Math.min(end - base + 1, chunk.data.length);
        controller.enqueue(new Uint8Array(chunk.data.subarray(from, to)));
        index++;
      } catch (error) {
        controller.error(error);
      }
    },
  });
}

/* ---------------------------------------------------------------- crop */

export async function cropImage(id: string, area: { x: number; y: number; width: number; height: number }, userId: string) {
  const found = await readMediaBytes(id);
  if (!found || found.media.kind !== "image") throw new HttpError(404, "Image not found.");
  const { media, bytes } = found;
  const W = media.width ?? 0;
  const H = media.height ?? 0;
  const left = Math.max(0, Math.min(W - 1, Math.round(area.x)));
  const top = Math.max(0, Math.min(H - 1, Math.round(area.y)));
  const width = Math.max(1, Math.min(W - left, Math.round(area.width)));
  const height = Math.max(1, Math.min(H - top, Math.round(area.height)));
  if (width < 16 || height < 16) throw new HttpError(400, "The crop is too small (at least 16 × 16 pixels).");
  const pipeline = sharp(bytes, { limitInputPixels: MAX_PIXELS }).extract({ left, top, width, height }).keepIccProfile();
  const out =
    media.mimeType === "image/png"
      ? await pipeline.png({ compressionLevel: 9 }).toBuffer()
      : media.mimeType === "image/webp"
        ? await pipeline.webp({ quality: 92 }).toBuffer()
        : await pipeline.jpeg({ quality: 92, mozjpeg: true, chromaSubsampling: "4:4:4" }).toBuffer();
  return storeBuffer({ buffer: out, fileName: media.fileName.replace(/(\.[a-z0-9]+)$/i, "-crop$1"), alt: media.alt, source: "crop", userId, kind: "image" });
}

/* ---------------------------------------------------------------- usage (deletion guard) */

const USAGE_LABELS: Record<string, string> = {
  slotImages: "image slot",
  slotMobileImages: "image slot (mobile)",
  introBackgrounds: "opening background",
  viewerBackgrounds: "profile card background",
  heroBackgrounds: "hero background",
  navLogos: "navigation logo",
  experienceLogos: "work experience logo",
  educationLogos: "education logo",
  episodePosters: "episode poster",
  episodeDetails: "episode detail photo",
  educationImages: "college photo",
  projectMedia: "project image",
  certificationImages: "certification image",
  resumes: "resume (history)",
  socialIcons: "social icon",
  siteLogos: "site logo",
  siteFavicons: "favicon",
  siteDefaultImages: "default image",
  seoImages: "social share image",
};

/** Where a file is used in the draft, plus whether the live (published) site still shows it. */
export async function mediaUsage(id: string): Promise<{ uses: string[]; live: boolean }> {
  const row = await db().media.findUnique({
    where: { id },
    select: { _count: { select: Object.fromEntries(Object.keys(USAGE_LABELS).map((k) => [k, true])) as Record<keyof typeof USAGE_LABELS, true> } },
  });
  if (!row) return { uses: [], live: false };
  const counts = row._count as Record<string, number>;
  const uses = Object.entries(counts)
    .filter(([, n]) => n > 0)
    .map(([k, n]) => `${n} × ${USAGE_LABELS[k] ?? k}`);
  const latest = await db().publishedContent.findFirst({ orderBy: { version: "desc" }, select: { content: true } });
  const live = latest ? JSON.stringify(latest.content).includes(id) : false;
  return { uses, live };
}
