import type { MetadataRoute } from "next";
import { getPublishedSiteContent } from "@/lib/content/server";
import { siteUrl } from "@/lib/utils";

/** The admin panel and APIs are never indexed; the public site follows admin → SEO → "Allow search engines". */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const { seo } = await getPublishedSiteContent();
  return {
    rules: seo.robotsIndex
      ? { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] }
      : { userAgent: "*", disallow: "/" },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
