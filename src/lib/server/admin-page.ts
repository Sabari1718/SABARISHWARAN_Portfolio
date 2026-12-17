import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getAdminAuth, type AdminAuth } from "./auth";

/**
 * The signed-in admin for an admin page, or a redirect to the sign-in page. Called by the panel layout AND by every
 * admin page: a layout does not re-render on client-side navigation and does not stop its pages from rendering, so
 * each page checks the session itself (memoised, so one database lookup per request).
 */
export const requireAdminPage = cache(async (): Promise<AdminAuth> => {
  const auth = await getAdminAuth();
  if (!auth) redirect("/admin/login");
  return auth;
});
