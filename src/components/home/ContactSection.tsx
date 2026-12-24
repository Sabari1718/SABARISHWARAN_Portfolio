import type { CSSProperties, ReactNode } from "react";
import { ArrowUpRight, Download, Globe, Mail, MapPin, Phone, Send } from "lucide-react";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Reveal } from "@/components/ui/Reveal";
import { CineTitle } from "@/components/ui/CineTitle";
import { SocialIcon } from "@/components/ui/SocialIcon";
import { CopyEmailButton } from "./CopyEmailButton";
import { getSiteContent } from "@/lib/content/server";
import { parseHeadingSegments } from "@/lib/content/text";

type Channel = { key: string; label: string; value: string; href: string; icon: ReactNode; external?: boolean; download?: string };

const isExternal = (href: string) => /^https?:\/\//i.test(href);

/** CONTACT — the closing scene: red spotlight, one clear call to action, and every real channel (admin → Social Media & Contact). */
export async function ContactSection() {
  const { contact, profile, social, resume, text } = await getSiteContent();
  const showResume = resume.visible && Boolean(resume.url);

  const channels: Channel[] = [
    ...social
      .filter((l) => l.showInContact && l.url)
      .map<Channel>((l) => ({
        key: l.id,
        label: l.label,
        value: l.handle || l.label,
        href: l.url,
        icon: <SocialIcon link={l} size={22} />,
        external: isExternal(l.url),
      })),
    ...(contact.portfolioUrl
      ? [{ key: "portfolio", label: "Portfolio", value: contact.portfolioUrl.replace(/^https?:\/\//i, "").replace(/\/$/, ""), href: contact.portfolioUrl, icon: <Globe className="size-[22px]" aria-hidden="true" />, external: isExternal(contact.portfolioUrl) }]
      : []),
    ...(contact.showPhone && profile.phone
      ? [{ key: "phone", label: "Phone", value: profile.phone, href: `tel:${profile.phone.replace(/[^\d+]/g, "")}`, icon: <Phone className="size-[22px]" aria-hidden="true" /> }]
      : []),
    ...(showResume && resume.url
      ? [{ key: "resume", label: "Resume", value: "Download PDF", href: resume.url, icon: <Download className="size-[22px]" aria-hidden="true" />, download: resume.fileName }]
      : []),
  ];

  // desktop row: the e-mail card wider than the others (1.7fr 1fr 1fr 1fr with the four original cards)
  const cards = channels.length + (profile.email ? 1 : 0);
  const columns = profile.email ? ["1.7fr", ...Array<string>(Math.max(cards - 1, 0)).fill("1fr")].join(" ") : `repeat(${Math.max(cards, 1)}, minmax(0, 1fr))`;

  return (
    <section id="contact" aria-labelledby="contact-heading" data-testid="contact" className="relative isolate overflow-hidden py-10 sm:py-14">
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#050505_0%,#0b0b0d_60%,#050505_100%)]" />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-[75%] bg-[radial-gradient(55%_65%_at_50%_100%,rgba(var(--brand-rgb),0.32),rgba(var(--brand-rgb),0.095)_40%,transparent_72%)]" />
      <div aria-hidden="true" className="hero-flare absolute inset-x-[10%] bottom-[18%] -z-10 opacity-60" />

      <div className="gutter">
        <div className="mx-auto max-w-4xl text-center">
          {contact.eyebrow ? (
            <Reveal>
              <p className="inline-flex items-center gap-3 text-[0.72rem] font-extrabold tracking-[0.3em] text-accent-2 uppercase">
                <span aria-hidden="true" className="h-[2px] w-8 bg-accent" />
                {contact.eyebrow}
                <span aria-hidden="true" className="h-[2px] w-8 bg-accent" />
              </p>
            </Reveal>
          ) : null}
          <CineTitle
            id="contact-heading"
            text={contact.heading}
            segments={parseHeadingSegments(contact.heading, contact.headingAccent)}
            className="mt-4 text-[clamp(2.8rem,9vw,6.5rem)] uppercase"
          />
          <Reveal delay={0.15}>
            {contact.description ? (
              <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed whitespace-pre-line text-muted sm:text-lg">{contact.description}</p>
            ) : null}
            {contact.showLocation && profile.location ? (
              <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-muted">
                <MapPin className="size-4" aria-hidden="true" /> Based in {profile.location}
              </p>
            ) : null}
            <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
              {profile.email ? (
                <ButtonLink href={contact.hireHref} className="h-14 px-8">
                  <Send className="size-5" aria-hidden="true" />
                  {contact.buttonText || "Hire Me"}
                </ButtonLink>
              ) : null}
              {showResume && resume.url ? (
                <ButtonLink href={resume.url} download={resume.fileName} variant="secondary" className="h-14 px-8">
                  <Download className="size-5" aria-hidden="true" />
                  {resume.label}
                </ButtonLink>
              ) : null}
            </div>
          </Reveal>
        </div>

        {cards ? (
          <Reveal
            delay={0.1}
            className="contact-channels mx-auto mt-14 grid max-w-5xl gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-(--contact-cols)"
            style={{ "--contact-cols": columns } as CSSProperties}
          >
            {profile.email ? (
              <div className="relative flex flex-col rounded-xl bg-card/80 p-5 ring-1 ring-white/[0.08] backdrop-blur-sm ring-inset sm:col-span-2 lg:col-span-1">
                <span className="flex size-11 items-center justify-center rounded-md bg-accent/20 text-accent-2">
                  <Mail className="size-[22px]" aria-hidden="true" />
                </span>
                <p className="mt-4 text-xs font-bold tracking-[0.18em] text-muted uppercase">{text["contact.emailCaption"]}</p>
                <a href={`mailto:${profile.email}`} className="mt-1 font-bold [overflow-wrap:anywhere] text-white hover:text-accent-2">
                  {profile.email}
                </a>
                <div className="mt-auto pt-4">
                  <CopyEmailButton email={profile.email} />
                </div>
              </div>
            ) : null}

            {channels.map((c) => (
              <a
                key={c.key}
                href={c.href}
                {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                {...(c.download ? { download: c.download } : {})}
                className="group relative flex flex-col rounded-xl bg-card/80 p-5 ring-1 ring-white/[0.08] backdrop-blur-sm transition duration-300 ring-inset hover:-translate-y-1 hover:ring-accent/50 hover:shadow-[0_24px_48px_-26px_rgba(var(--brand-rgb),0.8)]"
              >
                <span className="flex size-11 items-center justify-center rounded-md bg-white/[0.07] text-white transition-colors group-hover:bg-accent group-hover:text-white">
                  {c.icon}
                </span>
                <p className="mt-4 text-xs font-bold tracking-[0.18em] text-muted uppercase">{c.label}</p>
                <p className="mt-1 font-bold [overflow-wrap:anywhere] text-white">{c.value}</p>
                <ArrowUpRight
                  className="absolute top-5 right-5 size-5 text-muted transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
                  aria-hidden="true"
                />
                {c.external ? <span className="sr-only">(opens in a new tab)</span> : null}
              </a>
            ))}
          </Reveal>
        ) : null}
      </div>
    </section>
  );
}
