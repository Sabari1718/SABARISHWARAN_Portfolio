import { adminRoute } from "@/lib/server/api";
import { HttpError } from "@/lib/server/auth";
import { CHUNK_SIZE, putChunk } from "@/lib/server/media";

/** PUT (raw bytes, application/octet-stream) — one part of an upload. */
export const PUT = adminRoute<{ id: string; index: string }>(async ({ request, params }) => {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > CHUNK_SIZE) throw new HttpError(413, "Upload part too large.");
  const body = Buffer.from(await request.arrayBuffer());
  if (body.length > CHUNK_SIZE) throw new HttpError(413, "Upload part too large.");
  await putChunk(params.id, Number(params.index), body);
  return { ok: true };
});
