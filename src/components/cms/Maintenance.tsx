import type { SiteContent } from "@/lib/content/types";

/** Replaces the whole public site while "Maintenance mode" is on (admin → Website Settings). */
export function Maintenance({ content }: { content: SiteContent }) {
  return (
    <main className="public-palette relative isolate flex min-h-svh flex-col items-center justify-center overflow-hidden px-6 text-center">
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(55%_45%_at_50%_45%,rgba(var(--brand-rgb),0.2),transparent_70%)]" />
      <p className="font-display text-[clamp(2.6rem,9vw,4.5rem)] leading-none tracking-[0.04em] text-accent">{content.nav.logoText}</p>
      <h1 className="font-display mt-6 text-[clamp(2rem,6vw,3.4rem)] leading-[0.95] tracking-[0.015em] text-white uppercase">Back soon</h1>
      <p className="mt-4 max-w-md text-muted">{content.settings.maintenanceMessage || "The portfolio is being updated. Please check back soon."}</p>
      {content.profile.email ? (
        <a href={`mailto:${content.profile.email}`} className="mt-8 rounded-md bg-white/[0.07] px-5 py-3 text-sm font-bold text-white ring-1 ring-white/12 ring-inset hover:bg-white/[0.12]">
          {content.profile.email}
        </a>
      ) : null}
    </main>
  );
}
