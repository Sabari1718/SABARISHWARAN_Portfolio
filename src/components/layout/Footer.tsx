import Link from "next/link";
import { Mail } from "lucide-react";
import { FooterActions } from "./FooterActions";
import { BrandLogo } from "@/components/ui/Logo";
import { CineTitle } from "@/components/ui/CineTitle";
import { SocialIcon } from "@/components/ui/SocialIcon";
import { isSectionLink } from "./nav-items";
import { getSiteContent } from "@/lib/content/server";

const socialClass =
  "inline-flex size-11 items-center justify-center rounded-full bg-white/[0.06] text-white/85 ring-1 ring-white/10 transition ring-inset hover:bg-accent hover:text-white hover:ring-accent";

export async function Footer() {
  const { profile, projects, nav, social, resume, settings, sections: copy } = await getSiteContent();
  const sections = nav.items.map((item) => ({ key: item.key, href: isSectionLink(item) ? `/#${item.id}` : item.href, label: item.label }));
  const footerSocial = social.filter((l) => l.showInFooter);
  return (
    <footer id="site-footer" className="relative border-t border-white/[0.06] bg-ink-2 max-md:pb-[calc(3.75rem+env(safe-area-inset-bottom))]">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/60 to-transparent" />
      <div className="gutter grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <BrandLogo className="text-[2.6rem]" deferred={false} />
          {settings.footerText ? <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">{settings.footerText}</p> : null}
          <div className="mt-5 flex gap-2">
            {footerSocial.map((link) => (
              <a key={link.id} href={link.url} target="_blank" rel="noopener noreferrer" aria-label={`${link.label} (opens in a new tab)`} className={socialClass}>
                <SocialIcon link={link} size={18} />
              </a>
            ))}
            {profile.email ? (
              <a href={`mailto:${profile.email}`} aria-label={`Email ${profile.shortName}`} className={socialClass}>
                <Mail className="size-[18px]" aria-hidden="true" />
              </a>
            ) : null}
          </div>
          <FooterActions />
        </div>

        <nav aria-label="Footer sections">
          <h2 className="text-xs font-bold tracking-[0.2em] text-white/60 uppercase">Browse</h2>
          <ul className="mt-3">
            {sections.map((s) => (
              <li key={s.key}>
                <Link href={s.href} className="inline-flex min-h-10 items-center text-sm text-muted transition hover:text-white">
                  {s.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Footer projects">
          <h2 className="text-xs font-bold tracking-[0.2em] text-white/60 uppercase">{copy.projects?.title || "Projects"}</h2>
          <ul className="mt-3">
            {projects.map((p, i) => (
              <li key={p.slug}>
                <Link href={`/projects/${p.slug}`} className="group inline-flex min-h-10 items-center gap-2.5 text-sm text-muted transition hover:text-white">
                  <span className="text-[0.7rem] font-bold text-subtle tabular-nums group-hover:text-accent-2">{String(i + 1).padStart(2, "0")}</span>
                  {p.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="text-xs font-bold tracking-[0.2em] text-white/60 uppercase">Get in touch</h2>
          <ul className="mt-3 text-sm">
            {profile.email ? (
              <li>
                <a href={`mailto:${profile.email}`} className="inline-flex min-h-10 items-center break-all text-muted transition hover:text-white">
                  {profile.email}
                </a>
              </li>
            ) : null}
            {resume.visible && resume.url ? (
              <li>
                <a href={resume.url} download={resume.fileName} className="inline-flex min-h-10 items-center text-muted transition hover:text-white">
                  Download resume
                </a>
              </li>
            ) : null}
            {profile.location ? <li className="flex min-h-10 items-center text-muted">{profile.location}</li> : null}
          </ul>
        </div>
      </div>
      <div className="gutter border-t border-white/[0.06] py-10 text-center sm:py-14">
        <CineTitle
          text="YOU'VE SEEN MY JOURNEY. NOT MY LIMITS."
          accent={["NOT", "MY", "LIMITS."]}
          className="text-[clamp(2.8rem,9vw,6.5rem)] uppercase"
        />
      </div>
      <div className="gutter flex flex-col gap-2 border-t border-white/[0.06] py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>{settings.copyrightText}</p>
        {settings.footerCredit ? <p>{settings.footerCredit}</p> : null}
      </div>
    </footer>
  );
}
