import { draftMode } from "next/headers";

/** POST (form on the preview banner) — leaves the draft preview and returns to the live home page. */
export async function POST(request: Request) {
  (await draftMode()).disable();
  return Response.redirect(new URL("/", request.url), 303);
}
