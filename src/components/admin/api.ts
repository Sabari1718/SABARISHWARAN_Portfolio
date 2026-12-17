"use client";

/*
 * Browser side of the admin API. Every write carries the session's CSRF token. A request that fails always throws
 * (with the server's message), so the panel never reports success for a save that did not happen.
 */

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public fields?: Record<string, string>,
    public details?: unknown,
  ) {
    super(message);
  }
  /** the field the server complained about, if any */
  get field(): string | undefined {
    const d = this.details as { field?: string } | undefined;
    return d?.field ?? (this.fields ? Object.keys(this.fields)[0] : undefined);
  }
}

let csrfToken = "";
export const setCsrfToken = (token: string) => {
  csrfToken = token;
};

function onSignedOut() {
  if (typeof window !== "undefined" && !window.location.pathname.startsWith("/admin/login")) {
    // a full page load on purpose: the signed-out tab must not keep admin data in memory
    window.setTimeout(() => window.location.replace(`/admin/login?next=${encodeURIComponent(window.location.pathname)}`), 1200);
  }
}

export async function api<T = unknown>(method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", url: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(method !== "GET" ? { "X-CSRF-Token": csrfToken } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Network error — the server could not be reached. Nothing was saved; check your connection and try again.", 0);
  }
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    /* empty or non-JSON body */
  }
  if (!res.ok) {
    const d = (data ?? {}) as { error?: string; fields?: Record<string, string>; details?: unknown };
    if (res.status === 401) onSignedOut();
    throw new ApiError(d.error ?? `The request failed (${res.status}).`, res.status, d.fields, d.details);
  }
  return data as T;
}

/* ---------------------------------------------------------------- uploads */

export type UploadKind = "image" | "video" | "document";

export const UPLOAD_LIMITS: Record<UploadKind, { types: Record<string, string[]>; maxBytes: number; label: string; accept: string }> = {
  image: { types: { "image/jpeg": ["jpg", "jpeg"], "image/png": ["png"], "image/webp": ["webp"] }, maxBytes: 15 * 1024 * 1024, label: "JPG, PNG or WebP · up to 15 MB", accept: "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" },
  video: { types: { "video/mp4": ["mp4"], "video/webm": ["webm"] }, maxBytes: 40 * 1024 * 1024, label: "MP4 or WebM · up to 40 MB", accept: "video/mp4,video/webm,.mp4,.webm" },
  document: { types: { "application/pdf": ["pdf"] }, maxBytes: 10 * 1024 * 1024, label: "PDF · up to 10 MB", accept: "application/pdf,.pdf" },
};

export interface UploadedMedia {
  id: string;
  kind: UploadKind;
  fileName: string;
  mimeType: string;
  size: number;
  width: number | null;
  height: number | null;
  alt: string;
  blurDataUrl: string | null;
  createdAt: string;
  url: string;
}

/** The file's type from its name when the browser does not say. */
function mimeOf(file: File): string {
  if (file.type) return file.type === "image/jpg" ? "image/jpeg" : file.type;
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  for (const rule of Object.values(UPLOAD_LIMITS)) for (const [mime, exts] of Object.entries(rule.types)) if (exts.includes(ext)) return mime;
  return "application/octet-stream";
}

/** A user-facing problem with the file before anything is sent, or null. */
export function checkFile(file: File, kinds: UploadKind[]): string | null {
  const mime = mimeOf(file);
  const kind = kinds.find((k) => mime in UPLOAD_LIMITS[k].types);
  if (!kind) return `${file.name}: this file type is not allowed here (${kinds.map((k) => UPLOAD_LIMITS[k].label.split(" ·")[0]).join(" or ")}).`;
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!UPLOAD_LIMITS[kind].types[mime].includes(ext)) return `${file.name}: the name should end in .${UPLOAD_LIMITS[kind].types[mime][0]}.`;
  if (file.size === 0) return `${file.name} is empty.`;
  if (file.size > UPLOAD_LIMITS[kind].maxBytes) return `${file.name} is ${(file.size / 1024 / 1024).toFixed(1)} MB — the limit is ${UPLOAD_LIMITS[kind].maxBytes / 1024 / 1024} MB.`;
  return null;
}

function putChunk(url: string, blob: Blob, onProgress: (loaded: number) => void, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", "application/octet-stream");
    xhr.setRequestHeader("X-CSRF-Token", csrfToken);
    xhr.upload.onprogress = (e) => onProgress(e.loaded);
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve();
      let message = `Upload failed (${xhr.status}).`;
      try {
        message = (JSON.parse(xhr.responseText) as { error?: string }).error ?? message;
      } catch {
        /* keep default */
      }
      if (xhr.status === 401) onSignedOut();
      reject(new ApiError(message, xhr.status));
    };
    xhr.onerror = () => reject(new ApiError("Network error during the upload.", 0));
    xhr.onabort = () => reject(new ApiError("Upload cancelled.", 499));
    signal?.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.send(blob);
  });
}

/**
 * Uploads one file in chunks with real progress (0–1), retrying a failed chunk up to 3 times. Resolves only when
 * the server has checked and stored the whole file.
 */
export async function uploadFile(file: File, opts: { kinds: UploadKind[]; alt?: string; onProgress?: (fraction: number) => void; signal?: AbortSignal }): Promise<UploadedMedia> {
  const problem = checkFile(file, opts.kinds);
  if (problem) throw new ApiError(problem, 415);
  const mimeType = mimeOf(file);
  const kind = opts.kinds.find((k) => mimeType in UPLOAD_LIMITS[k].types);
  const start = await api<{ id: string; chunkSize: number; chunkCount: number }>("POST", "/api/admin/media/uploads", { fileName: file.name, mimeType, size: file.size, kind });
  let done = 0;
  try {
    for (let index = 0; index < start.chunkCount; index++) {
      const blob = file.slice(index * start.chunkSize, Math.min(file.size, (index + 1) * start.chunkSize));
      for (let attempt = 1; ; attempt++) {
        try {
          await putChunk(`/api/admin/media/uploads/${start.id}/chunks/${index}`, blob, (loaded) => opts.onProgress?.(Math.min(0.97, (done + loaded) / file.size)), opts.signal);
          break;
        } catch (error) {
          const status = error instanceof ApiError ? error.status : 0;
          if (attempt >= 3 || (status >= 400 && status < 500) || status === 499) throw error;
          await new Promise((r) => setTimeout(r, 600 * attempt));
        }
      }
      done += blob.size;
      opts.onProgress?.(Math.min(0.97, done / file.size));
    }
    const { item } = await api<{ item: UploadedMedia }>("POST", `/api/admin/media/uploads/${start.id}/complete`, { alt: opts.alt ?? "", kind });
    opts.onProgress?.(1);
    return item;
  } catch (error) {
    void api("DELETE", `/api/admin/media/uploads/${start.id}`).catch(() => undefined);
    throw error;
  }
}

export const formatBytes = (n: number) => (n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

export function timeAgo(iso: string | Date): string {
  const t = typeof iso === "string" ? new Date(iso).getTime() : iso.getTime();
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} day${d === 1 ? "" : "s"} ago`;
  return new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
