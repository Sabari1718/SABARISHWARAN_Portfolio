import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { z } from "zod";
import { adminRoute, logActivity, readJson } from "@/lib/server/api";
import { HttpError } from "@/lib/server/auth";
import { publicMedia, storeBuffer, UPLOAD_RULES, type MediaKind } from "@/lib/server/media";

/*
 * POST { url, kind? } — copies a picture (or video) from a public https:// address into the media library, so the
 * site never depends on someone else's server. Only public internet addresses are fetched (no localhost, private
 * networks or cloud metadata addresses), redirects are re-checked, and the real file type is detected from its
 * bytes exactly like an upload from the device.
 */

const Body = z.object({ url: z.string().trim().url().max(2000), kind: z.enum(["image", "video"]).default("image") });

function privateAddress(ip: string): boolean {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    if (v.startsWith("::ffff:")) return privateAddress(v.slice(7));
    return v === "::" || v === "::1" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe8") || v.startsWith("fe9") || v.startsWith("fea") || v.startsWith("feb");
  }
  const [a, b] = ip.split(".").map(Number);
  return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || a >= 224;
}

async function assertPublic(url: URL) {
  if (url.protocol !== "https:") throw new HttpError(422, "Only https:// addresses can be imported.");
  if (url.username || url.password) throw new HttpError(422, "Addresses with a user name or password can’t be imported.");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true }).catch(() => []);
  if (!addresses.length) throw new HttpError(422, "That address could not be found.");
  if (addresses.some((a) => privateAddress(a.address))) throw new HttpError(422, "Only public internet addresses can be imported.");
}

export const POST = adminRoute(async ({ request, auth }) => {
  const { url: raw, kind } = Body.parse(await readJson(request, 10_000));
  const max = UPLOAD_RULES[kind as MediaKind].maxBytes;
  let url = new URL(raw);
  let response: Response | null = null;
  for (let hop = 0; hop < 4; hop++) {
    await assertPublic(url);
    response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(15_000), headers: { "User-Agent": "portfolio-cms-import", Accept: kind === "video" ? "video/*" : "image/*" } });
    const next = response.status >= 300 && response.status < 400 ? response.headers.get("location") : null;
    if (!next) break;
    url = new URL(next, url);
    response = null;
  }
  if (!response) throw new HttpError(422, "Too many redirects.");
  if (!response.ok || !response.body) throw new HttpError(422, `The address answered with an error (${response.status}).`);
  if (Number(response.headers.get("content-length") ?? 0) > max) throw new HttpError(413, `The file is larger than ${Math.round(max / 1024 / 1024)} MB.`);

  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = response.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) {
      await reader.cancel();
      throw new HttpError(413, `The file is larger than ${Math.round(max / 1024 / 1024)} MB.`);
    }
    chunks.push(value);
  }
  const name = decodeURIComponent(url.pathname.split("/").pop() || "imported").slice(0, 100) || "imported";
  let media;
  try {
    media = await storeBuffer({ buffer: Buffer.concat(chunks), fileName: name, source: "url", userId: auth.user.id, kind: kind as MediaKind });
  } catch (e) {
    if (e instanceof HttpError) throw e;
    throw new HttpError(422, `That address is not a ${kind === "video" ? "video (MP4 or WebM)" : "picture (JPG, PNG or WebP)"} the site can use.`);
  }
  await logActivity(auth.user.id, "upload", "media", media.id, `Imported ${media.fileName} from ${url.hostname}`);
  return { item: publicMedia(media) };
});
