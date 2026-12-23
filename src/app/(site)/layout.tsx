import "./mobile.css";
import { TouchFeedback } from "@/components/layout/TouchFeedback";
import { OffscreenPause } from "@/components/layout/OffscreenPause";
import type { Metadata } from "next";
import { MainNavigation } from "@/components/layout/MainNavigation";
import { Footer } from "@/components/layout/Footer";
import { Providers } from "@/components/layout/Providers";
import { SeriesOpening } from "@/components/intro/SeriesOpening";
import { CustomCursor } from "@/components/ui/CustomCursor";
import { ProjectTransitionLayer } from "@/components/transitions/ProjectTransition";
import { ProfileSelection } from "@/components/profiles/ProfileSelection";
import { InlineScript } from "@/components/ui/InlineScript";
import { PreviewBanner } from "@/components/cms/PreviewBanner";
import { ContentVersionWatcher } from "@/components/cms/ContentVersionWatcher";
import { Maintenance } from "@/components/cms/Maintenance";
import { introBootScript } from "@/lib/intro";
import { perfBootScript } from "@/lib/perf-tier";
import { ContentProvider } from "@/lib/content/context";
import { getSiteContent } from "@/lib/content/server";
import type { SiteContent } from "@/lib/content/types";
import { siteUrl } from "@/lib/utils";
import { DEFAULT_LAYOUT, DEFAULT_MOTION, DEFAULT_THEME, rgbChannels, themeCss } from "@/lib/content/site-config";

/** Meta tags from the published SEO settings (admin → SEO). */
export async function generateMetadata(): Promise<Metadata> {
  const { seo, profile, settings } = await getSiteContent();
  return {
    title: { default: seo.title, template: seo.titleTemplate },
    description: seo.description,
    applicationName: profile.brand,
    authors: [{ name: profile.name, ...(profile.linkedin ? { url: profile.linkedin } : {}) }],
    creator: profile.name,
    keywords: seo.keywords,
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      siteName: profile.brand,
      title: seo.ogTitle,
      description: seo.ogDescription,
      url: "/",
      locale: "en_IN",
    },
    twitter: { card: seo.twitterCard, title: seo.ogTitle, description: seo.ogDescription },
    robots: seo.robotsIndex ? { index: true, follow: true } : { index: false, follow: false },
    ...(settings.favicon ? { icons: { icon: [{ url: settings.favicon.src, type: undefined }] } } : {}),
  };
}

function personJsonLd({ profile, social, skills }: SiteContent) {
  const parts = profile.location.split(",").map((s) => s.trim()).filter(Boolean);
  const country = parts.length > 1 ? parts[parts.length - 1] : "";
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.name,
    jobTitle: profile.title,
    ...(profile.email ? { email: `mailto:${profile.email}` } : {}),
    ...(parts.length
      ? { address: { "@type": "PostalAddress", addressLocality: parts[0], ...(country ? { addressCountry: country === "India" ? "IN" : country } : {}) } }
      : {}),
    url: siteUrl,
    sameAs: social.map((s) => s.url),
    knowsAbout: [...new Set(skills.story.flatMap((c) => c.skills))].slice(0, 12),
  };
}

/**
 * Colours chosen in admin → Website Settings (legacy fields) and admin → Theme & Appearance / Animation / Section
 * Manager. Empty fields keep the design's own colours. The public palette is derived from --brand-red, so the
 * primary colour is applied there (and its RGB channels for the glows).
 */
function themeOverrides({ settings }: SiteContent): string {
  const { primary, secondary, accent, background } = settings.colors;
  const safe = (v: string) => /^#[0-9a-f]{3,8}$/i.test(v) || /^rgba?\([\d\s.,%]+\)$/i.test(v);
  const rgb = primary && safe(primary) ? rgbChannels(primary) : null;
  const vars = [
    primary && safe(primary) ? `--brand-red:${primary};--color-accent:${primary};${rgb ? `--brand-rgb:${rgb};` : ""}` : "",
    secondary && safe(secondary) ? `--color-accent-2:${secondary};` : "",
    accent && safe(accent) ? `--name-accent:${accent};` : "",
    background && safe(background) ? `--color-ink:${background};` : "",
  ].join("");
  const legacy = vars ? `:root:has(#site-shell),.public-palette{${vars}}` : "";
  // the Theme & Appearance page comes second, so its colours win over the legacy fields
  return legacy + themeCss(settings.theme ?? DEFAULT_THEME, settings.motion ?? DEFAULT_MOTION, settings.layout ?? DEFAULT_LAYOUT);
}

/** The public portfolio: opening, profile screen, navigation and footer around every page. */
export default async function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const content = await getSiteContent();
  const { settings } = content;
  // "draft" only when a signed-in admin turned the preview on (src/lib/content/server.ts)
  const preview = content.meta.source === "draft";
  const overrides = themeOverrides(content);

  if (settings.maintenanceMode && !preview) {
    return (
      <ContentProvider value={content}>
        <Maintenance content={content} />
      </ContentProvider>
    );
  }

  return (
    <ContentProvider value={content}>
      {settings.reduceMotion ? <InlineScript html={`document.documentElement.setAttribute("data-reduce-motion","")`} /> : null}
      {/* Runs before first paint: decides whether the series opening or the profile screen shows (see src/lib/intro.ts). */}
      <InlineScript html={introBootScript} />
      <InlineScript html={perfBootScript} />
      {/* built only from validated colours and numbers (src/lib/content/site-config.ts); "<" can never close the tag */}
      {overrides ? <style dangerouslySetInnerHTML={{ __html: overrides.replace(/</g, "\\3C ") }} /> : null}
      <Providers reduceMotion={settings.reduceMotion}>
        {/* SABARISHWARAN — THE SERIES  ─PLAY▶  profile screen  ─choose▶  portfolio */}
        <SeriesOpening />
        <ProfileSelection />
        <ProjectTransitionLayer />
        {settings.cursorEnabled ? <CustomCursor /> : null}
        {/* everything behind the profile screen (made inert while it is open) */}
        <div id="site-shell">
          <a
            href="#main"
            className="fixed top-3 left-3 z-[60] -translate-y-20 rounded-md bg-white px-4 py-2 font-bold text-ink transition focus:translate-y-0"
          >
            Skip to content
          </a>
          <TouchFeedback />
          <OffscreenPause />
          <MainNavigation />
          <main id="main">{children}</main>
          <Footer />
        </div>
      </Providers>
      {preview ? <PreviewBanner /> : content.meta.source === "published" ? <ContentVersionWatcher version={content.meta.version} /> : null}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd(content)).replace(/</g, "\\u003c") }} />
    </ContentProvider>
  );
}
