import { getPublishedVersion } from "@/lib/content/server";

/** GET — the live content version, so an open tab can tell that something newer was published. Public, no content. */
export async function GET() {
  let version = 0;
  try {
    version = await getPublishedVersion();
  } catch {
    return Response.json({ error: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  return Response.json({ version }, { headers: { "Cache-Control": "no-store" } });
}
