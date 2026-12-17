import type { MetadataRoute } from "next";
import { getPublishedSiteContent } from "@/lib/content/server";
import { siteUrl } from "@/lib/utils";

/** Home + every published project (a project published later appears after the next publish). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { projects, meta } = await getPublishedSiteContent();
  const lastModified = meta.publishedAt ? new Date(meta.publishedAt) : undefined;
  return [
    { url: `${siteUrl}/`, changeFrequency: "monthly", priority: 1, ...(lastModified ? { lastModified } : {}) },
    ...projects.map((p) => ({
      url: `${siteUrl}/projects/${p.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
      ...(lastModified ? { lastModified } : {}),
    })),
  ];
}
