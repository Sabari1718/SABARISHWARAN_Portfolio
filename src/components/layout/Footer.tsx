import { Mail } from "lucide-react";
import { FooterActions } from "./FooterActions";
import { BrandLogo } from "@/components/ui/Logo";
import { CineTitle } from "@/components/ui/CineTitle";
import { SocialIcon } from "@/components/ui/SocialIcon";
import { getSiteContent } from "@/lib/content/server";

const socialClass =
  "inline-flex size-11 items-center justify-center rounded-full bg-white/[0.06] text-white/85 ring-1 ring-white/10 transition ring-inset hover:bg-accent hover:text-white hover:ring-accent";

export async function Footer() {
  const { profile, social, settings } = await getSiteContent();
  const footerSocial = social.filter((l) => l.showInFooter);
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

        <div className="mt-14 w-full max-w-4xl border-t border-white/[0.06] pt-12">
          <p className="text-[0.72rem] font-extrabold tracking-[0.3em] text-muted uppercase">EVERY DREAM HAS A STORY</p>
          <div className="mt-4">
            <CineTitle
              text="ONCE, I DREAMED OF BEING HERE."
              accent={[]}
              className="text-[clamp(2.8rem,9vw,6.5rem)] uppercase"
            />
            <CineTitle
              text="NOW, I DREAM EVEN BIGGER."
              accent={["NOW,", "I", "DREAM", "EVEN", "BIGGER."]}
              className="mt-1 text-[clamp(2.8rem,9vw,6.5rem)] uppercase"
            />
          </div>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            The struggles shaped me. The dreams kept me going. And the journey is far from over.
          </p>
          <div aria-hidden="true" className="mx-auto mt-10 h-px w-full max-w-md bg-gradient-to-r from-transparent via-accent/40 to-transparent" />
          <p className="mt-6 text-xs font-extrabold tracking-[0.28em] text-accent uppercase">TO BE CONTINUED...</p>
        </div>
      </div>
      <div className="gutter flex flex-col gap-2 border-t border-white/[0.06] py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>{settings.copyrightText}</p>
        {settings.footerCredit ? <p>{settings.footerCredit}</p> : null}
      </div>
    </footer>
  );
}
