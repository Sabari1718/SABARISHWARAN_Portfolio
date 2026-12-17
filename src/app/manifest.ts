import type { MetadataRoute } from "next";
import { getPublishedSiteContent } from "@/lib/content/server";

const safeColor = (v: string) => /^#[0-9a-f]{3,8}$/i.test(v);

/** Web app manifest, from the published content (admin → Website Settings / Personal Profile). */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const { profile, settings } = await getPublishedSiteContent();
  const background = safeColor(settings.colors.background) ? settings.colors.background : "#050505";
  const favicon = settings.favicon;
  return {
    name: settings.siteTitle || `${profile.brand} — ${profile.name}`,
    short_name: profile.brand || profile.shortName,
    description: `Portfolio of ${profile.name}, ${profile.title}.`,
    start_url: "/",
    display: "standalone",
    background_color: background,
    theme_color: background,
    icons: favicon ? [{ src: favicon.src, sizes: `${favicon.width}x${favicon.height}` }] : [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
