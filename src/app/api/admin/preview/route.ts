import { draftMode } from "next/headers";
import { adminRoute } from "@/lib/server/api";

/** POST — this browser now sees the draft on the public pages (only while signed in as an admin). */
export const POST = adminRoute(async () => {
  (await draftMode()).enable();
  return { ok: true };
});

/** DELETE — back to the published site. */
export const DELETE = adminRoute(async () => {
  (await draftMode()).disable();
  return { ok: true };
});
