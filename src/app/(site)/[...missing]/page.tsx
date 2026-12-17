import { notFound } from "next/navigation";

/*
 * Any address no other route matches renders the 404 page inside the site layout (navigation, footer), as before
 * the admin panel got its own layout. Rendered per request so unknown URLs never fill the page cache.
 */
export const dynamic = "force-dynamic";

export default function Missing() {
  notFound();
}
