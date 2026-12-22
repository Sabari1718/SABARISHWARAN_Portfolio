import { Mail } from "lucide-react";
import { FooterActions } from "./FooterActions";
import { BrandLogo } from "@/components/ui/Logo";
import { CineTitle } from "@/components/ui/CineTitle";
import { SocialIcon } from "@/components/ui/SocialIcon";
import { getSiteContent } from "@/lib/content/server";
import { FOOTER_ENDING_DEFAULTS, FOOTER_ENDING_KEY } from "@/lib/content/footer";

const socialClass =
  "inline-flex size-11 items-center justify-center rounded-full bg-white/[0.06] text-white/85 ring-1 ring-white/10 transition ring-inset hover:bg-accent hover:text-white hover:ring-accent";

export async function Footer() {
  const { profile, social, settings, sections } = await getSiteContent();
  const footerSocial = social.filter((l) => l.showInFooter);
  const row = sections[FOOTER_ENDING_KEY];
  const ending = row
    ? { eyebrow: row.eyebrow, line1: row.title, line2: row.accent, paragraph: row.description, closing: row.subtitle }
    : FOOTER_ENDING_DEFAULTS;
  return (
    <footer id="site-footer" className="relative border-t border-white/[0.06] bg-ink-2 max-md:pb-[calc(3.75rem+env(safe-area-inset-bottom))]">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/60 to-transparent" />
      <div className="gutter flex flex-col items-center py-14 text-center">
        <BrandLogo className="text-[2.6rem]" deferred={false} />
        {settings.footerText ? <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">{settings.footerText}</p> : null}
        <div className="mt-5 flex justify-center gap-2">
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

        {ending.eyebrow || ending.line1 || ending.line2 || ending.paragraph || ending.closing ? (
          <div className="mt-14 w-full max-w-4xl border-t border-white/[0.06] pt-12">
            {ending.eyebrow ? <p className="text-[0.72rem] font-extrabold tracking-[0.3em] text-muted uppercase">{ending.eyebrow}</p> : null}
            {ending.line1 || ending.line2 ? (
              <div className="mt-4">
                {ending.line1 ? <CineTitle text={ending.line1} accent={[]} className="text-[clamp(2.8rem,9vw,6.5rem)] uppercase" /> : null}
                {ending.line2 ? (
                  <CineTitle text={ending.line2} accent={ending.line2.split(/\s+/).filter(Boolean)} className="mt-1 text-[clamp(2.8rem,9vw,6.5rem)] uppercase" />
                ) : null}
              </div>
            ) : null}
            {ending.paragraph ? <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">{ending.paragraph}</p> : null}
            {ending.closing ? (
              <>
                <div aria-hidden="true" className="mx-auto mt-10 h-px w-full max-w-md bg-gradient-to-r from-transparent via-accent/40 to-transparent" />
                <p className="mt-6 text-xs font-extrabold tracking-[0.28em] text-accent uppercase">{ending.closing}</p>
              </>
            ) : null}
          </div>
        ) : null}
        {settings.layout.footerCopyright && (settings.copyrightText || settings.footerCredit) ? (
          <div className="mt-10 space-y-1 text-xs text-muted">
            {settings.copyrightText ? <p>{settings.copyrightText}</p> : null}
            {settings.footerCredit ? <p className="text-subtle">{settings.footerCredit}</p> : null}
          </div>
        ) : null}
      </div>
    </footer>
  );
}
